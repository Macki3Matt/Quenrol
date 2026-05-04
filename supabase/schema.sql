-- Quenrol Supabase schema
-- Run this in the Supabase SQL Editor before starting the Vite app.

create extension if not exists "pgcrypto";

-- Enums ----------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('user', 'admin');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.ticket_status as enum ('waiting', 'called', 'in_service', 'held', 'completed', 'no_show', 'cancelled');
exception when duplicate_object then null;
end $$;

-- Helpers --------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role public.user_role not null default 'user',
  user_category text default 'Student',
  student_no text,
  contact_number text,
  avatar_url text,
  preferred_threshold int not null default 5 check (preferred_threshold in (5, 10, 20)),
  notification_settings jsonb not null default '{"notifyWhenSlotsAway":5,"showNowServing":true,"showEstimatedWait":true,"showPeopleAhead":true,"browserPush":false}'::jsonb,
  theme text not null default 'system' check (theme in ('light','dark','system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only an admin can change roles.';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists profiles_prevent_role_escalation on public.profiles;
create trigger profiles_prevent_role_escalation before update on public.profiles
for each row execute function public.prevent_role_escalation();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1))
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Core tables ----------------------------------------------------------------
create table if not exists public.offices (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  average_service_minutes int not null default 5 check (average_service_minutes > 0),
  is_open boolean not null default true,
  current_ticket_number int not null default 0,
  announcement text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists offices_set_updated_at on public.offices;
create trigger offices_set_updated_at before update on public.offices
for each row execute function public.set_updated_at();

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  office_id uuid not null references public.offices(id) on delete cascade,
  name text not null,
  service_minutes int not null default 5 check (service_minutes > 0),
  created_at timestamptz not null default now(),
  unique (office_id, name)
);

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  office_id uuid not null references public.offices(id) on delete cascade,
  transaction_id uuid references public.transactions(id) on delete set null,
  ticket_number int not null,
  ticket_code text not null unique,
  status public.ticket_status not null default 'waiting',
  student_type text,
  concern text,
  source text not null default 'online' check (source in ('online','walk_in','kiosk')),
  priority boolean not null default false,
  presence_confirmed boolean not null default false,
  called_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancelled_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tickets_office_status_created_idx on public.tickets (office_id, status, priority desc, created_at);
create index if not exists tickets_user_status_idx on public.tickets (user_id, status);
create unique index if not exists tickets_one_active_per_user_per_office_idx
on public.tickets (user_id, office_id)
where user_id is not null and status in ('waiting','called','in_service','held');

drop trigger if exists tickets_set_updated_at on public.tickets;
create trigger tickets_set_updated_at before update on public.tickets
for each row execute function public.set_updated_at();

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid references public.tickets(id) on delete set null,
  user_id uuid references public.profiles(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  sender_role public.user_role not null default 'user',
  body text not null check (length(trim(body)) > 0 and length(body) <= 500),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists messages_user_created_idx on public.messages (user_id, created_at);
create index if not exists messages_ticket_created_idx on public.messages (ticket_id, created_at);

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  ticket_id uuid references public.tickets(id) on delete set null,
  office_id uuid references public.offices(id) on delete set null,
  previous_status public.ticket_status,
  next_status public.ticket_status,
  created_at timestamptz not null default now()
);

-- View -----------------------------------------------------------------------
create or replace view public.ticket_queue_view
with (security_invoker = true)
as
select
  t.*,
  o.name as office_name,
  o.code as office_code,
  tr.name as transaction_name,
  case
    when t.status = 'waiting' then (
      select count(*)::int
      from public.tickets before_t
      where before_t.office_id = t.office_id
        and before_t.status = 'waiting'
        and (
          before_t.priority > t.priority
          or (before_t.priority = t.priority and before_t.created_at < t.created_at)
        )
    )
    else 0
  end as people_ahead,
  case
    when t.status = 'waiting' then greatest(0, (
      select count(*)::int
      from public.tickets before_t
      where before_t.office_id = t.office_id
        and before_t.status = 'waiting'
        and (
          before_t.priority > t.priority
          or (before_t.priority = t.priority and before_t.created_at < t.created_at)
        )
    ) * coalesce(tr.service_minutes, o.average_service_minutes))
    else 0
  end as estimated_wait_minutes,
  (
    select current_t.ticket_code
    from public.tickets current_t
    where current_t.office_id = t.office_id
      and current_t.status in ('called','in_service')
    order by current_t.called_at desc nulls last, current_t.updated_at desc
    limit 1
  ) as current_serving
from public.tickets t
join public.offices o on o.id = t.office_id
left join public.transactions tr on tr.id = t.transaction_id;

-- RPCs -----------------------------------------------------------------------
create or replace function public.create_ticket(
  office_input uuid,
  transaction_input uuid,
  student_type_input text default null,
  concern_input text default null,
  source_input text default 'online'
)
returns public.tickets
language plpgsql
security definer
set search_path = public
as $$
declare
  auth_user uuid := auth.uid();
  office_row public.offices%rowtype;
  next_number int;
  new_ticket public.tickets%rowtype;
begin
  if auth_user is null then
    raise exception 'Please log in before getting a ticket.';
  end if;

  select * into office_row from public.offices where id = office_input for update;
  if not found then
    raise exception 'Office not found.';
  end if;
  if office_row.is_open = false then
    raise exception 'This office is currently closed.';
  end if;

  if exists (
    select 1 from public.tickets
    where user_id = auth_user
      and office_id = office_input
      and status in ('waiting','called','in_service','held')
  ) then
    raise exception 'You already have an active ticket for this office.';
  end if;

  next_number := office_row.current_ticket_number + 1;
  update public.offices set current_ticket_number = next_number where id = office_input;

  insert into public.tickets (user_id, office_id, transaction_id, ticket_number, ticket_code, student_type, concern, source)
  values (
    auth_user,
    office_input,
    transaction_input,
    next_number,
    '#' || office_row.code || '-' || lpad(next_number::text, 3, '0'),
    student_type_input,
    concern_input,
    coalesce(source_input, 'online')
  )
  returning * into new_ticket;

  return new_ticket;
end;
$$;

create or replace function public.confirm_presence_ticket(ticket_input uuid)
returns public.tickets
language plpgsql
security definer
set search_path = public
as $$
declare
  row_ticket public.tickets%rowtype;
begin
  update public.tickets
  set presence_confirmed = true
  where id = ticket_input
    and user_id = auth.uid()
    and status in ('waiting','called','held')
  returning * into row_ticket;

  if not found then
    raise exception 'Ticket not found or cannot be confirmed.';
  end if;
  return row_ticket;
end;
$$;

create or replace function public.cancel_ticket(ticket_input uuid, reason_input text default 'Cancelled by user')
returns public.tickets
language plpgsql
security definer
set search_path = public
as $$
declare
  row_ticket public.tickets%rowtype;
begin
  update public.tickets
  set status = 'cancelled', cancelled_at = now(), cancelled_reason = reason_input
  where id = ticket_input
    and user_id = auth.uid()
    and status in ('waiting','called','held')
  returning * into row_ticket;

  if not found then
    raise exception 'Ticket not found or cannot be cancelled.';
  end if;
  return row_ticket;
end;
$$;

create or replace function public.undo_cancel_ticket(ticket_input uuid)
returns public.tickets
language plpgsql
security definer
set search_path = public
as $$
declare
  row_ticket public.tickets%rowtype;
begin
  update public.tickets
  set status = 'waiting', cancelled_at = null, cancelled_reason = null
  where id = ticket_input
    and user_id = auth.uid()
    and status = 'cancelled'
    and cancelled_at > now() - interval '2 minutes'
  returning * into row_ticket;

  if not found then
    raise exception 'Undo window expired or ticket cannot be restored.';
  end if;
  return row_ticket;
end;
$$;

create or replace function public.admin_call_next(office_input uuid)
returns public.tickets
language plpgsql
security definer
set search_path = public
as $$
declare
  next_ticket public.tickets%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Admin access required.';
  end if;

  select * into next_ticket
  from public.tickets
  where office_id = office_input
    and status = 'waiting'
  order by priority desc, created_at asc
  limit 1
  for update skip locked;

  if not found then
    raise exception 'No waiting ticket found.';
  end if;

  update public.tickets
  set status = 'called', called_at = now()
  where id = next_ticket.id
  returning * into next_ticket;

  insert into public.audit_logs (actor_id, action, ticket_id, office_id, previous_status, next_status)
  values (auth.uid(), 'admin_call_next', next_ticket.id, office_input, 'waiting', 'called');

  return next_ticket;
end;
$$;

create or replace function public.admin_set_ticket_status(ticket_input uuid, status_input text)
returns public.tickets
language plpgsql
security definer
set search_path = public
as $$
declare
  next_status public.ticket_status;
  previous public.ticket_status;
  row_ticket public.tickets%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Admin access required.';
  end if;

  next_status := status_input::public.ticket_status;
  select status into previous from public.tickets where id = ticket_input;
  if not found then
    raise exception 'Ticket not found.';
  end if;

  update public.tickets
  set status = next_status,
      completed_at = case when next_status = 'completed' then now() else completed_at end,
      called_at = case when next_status in ('called','in_service') and called_at is null then now() else called_at end
  where id = ticket_input
  returning * into row_ticket;

  insert into public.audit_logs (actor_id, action, ticket_id, office_id, previous_status, next_status)
  values (auth.uid(), 'admin_set_ticket_status', row_ticket.id, row_ticket.office_id, previous, next_status);

  return row_ticket;
end;
$$;

-- Row Level Security ---------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.offices enable row level security;
alter table public.transactions enable row level security;
alter table public.tickets enable row level security;
alter table public.messages enable row level security;
alter table public.feedback enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
for insert to authenticated
with check (id = auth.uid());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles
for update to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

drop policy if exists "offices_read_authenticated" on public.offices;
create policy "offices_read_authenticated" on public.offices
for select to authenticated
using (true);

drop policy if exists "offices_admin_write" on public.offices;
create policy "offices_admin_write" on public.offices
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "transactions_read_authenticated" on public.transactions;
create policy "transactions_read_authenticated" on public.transactions
for select to authenticated
using (true);

drop policy if exists "transactions_admin_write" on public.transactions;
create policy "transactions_admin_write" on public.transactions
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "tickets_select_own_or_admin" on public.tickets;
create policy "tickets_select_own_or_admin" on public.tickets
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists "tickets_insert_own_or_admin" on public.tickets;
create policy "tickets_insert_own_or_admin" on public.tickets
for insert to authenticated
with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "tickets_admin_update" on public.tickets;
create policy "tickets_admin_update" on public.tickets
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "messages_select_participant_or_admin" on public.messages;
create policy "messages_select_participant_or_admin" on public.messages
for select to authenticated
using (public.is_admin() or user_id = auth.uid() or sender_id = auth.uid());

drop policy if exists "messages_insert_participant_or_admin" on public.messages;
create policy "messages_insert_participant_or_admin" on public.messages
for insert to authenticated
with check (sender_id = auth.uid() and (public.is_admin() or user_id = auth.uid()));

drop policy if exists "feedback_insert_own" on public.feedback;
create policy "feedback_insert_own" on public.feedback
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists "feedback_select_own_or_admin" on public.feedback;
create policy "feedback_select_own_or_admin" on public.feedback
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists "audit_select_admin" on public.audit_logs;
create policy "audit_select_admin" on public.audit_logs
for select to authenticated
using (public.is_admin());

-- Realtime publication -------------------------------------------------------
do $$ begin
  execute 'alter publication supabase_realtime add table public.offices';
exception when duplicate_object then null;
end $$;

do $$ begin
  execute 'alter publication supabase_realtime add table public.tickets';
exception when duplicate_object then null;
end $$;

do $$ begin
  execute 'alter publication supabase_realtime add table public.messages';
exception when duplicate_object then null;
end $$;

-- Seed data ------------------------------------------------------------------
insert into public.offices (code, name, average_service_minutes, announcement)
values
  ('ENR', 'Enrollment Office', 7, 'Prepare your enrollment form and student ID.'),
  ('R', 'Registrar Office', 5, 'Please keep your digital ticket visible when called.'),
  ('C', 'Cashier Office', 4, 'Prepare exact payment details when possible.'),
  ('ADV', 'Advising Area', 8, 'Irregular students may need additional advising time.'),
  ('G', 'Guidance Office', 6, 'Please wait calmly until your ticket is called.')
on conflict (code) do update set name = excluded.name;

insert into public.transactions (office_id, name, service_minutes)
select o.id, v.name, v.service_minutes
from public.offices o
join (values
  ('ENR', 'Regular Enrollment', 7),
  ('ENR', 'Irregular Enrollment / Advising', 10),
  ('ENR', 'Document Verification', 5),
  ('R', 'Transcript / Records Request', 6),
  ('R', 'Certificate Request', 5),
  ('C', 'Payment', 4),
  ('C', 'Payment Follow-up', 5),
  ('ADV', 'Schedule Adjustment', 9),
  ('ADV', 'Subject Advising', 8),
  ('G', 'Guidance Consultation', 8)
) as v(code, name, service_minutes) on v.code = o.code
on conflict (office_id, name) do update set service_minutes = excluded.service_minutes;

-- After your first sign-in, make yourself an admin by replacing the email below:
-- update public.profiles set role = 'admin' where email = 'your-email@example.com';
