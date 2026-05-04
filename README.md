# Quenrol Final Working System

Quenrol is a responsive React + Supabase queue management app for enrollment and office transactions at ISU Roxas.

## Included features

- Email/password login and Google OAuth login through Supabase Auth.
- User queue portal with office, transaction, category, student type, and concern selection.
- One active ticket per user per office enforced in the database.
- Digital ticket page with now serving, people ahead, estimated wait, presence confirmation, cancellation warning, and undo.
- Admin Queue Officer dashboard with Call Next, Hold, Done, No-show, announcements, and undo.
- Floating chat button so users and admins can message each other.
- Profile page for user data and ticket history.
- Settings page for light/dark/system theme, browser notification permission, and notification customization.
- About page and Developers page with circular photo placeholders.
- Public display board route at `/display` for office screens.
- Minimalist UI, calm transitions, responsive layout, readable typography, and reduced-motion support.

## Tech stack

- React 19
- Vite
- TypeScript
- Supabase Auth, Postgres, RLS, RPC functions, and Realtime
- Framer Motion
- Lucide React icons

## Quick start

1. Create a Supabase project.
2. Open Supabase SQL Editor.
3. Copy and run `supabase/schema.sql`.
4. In Supabase Authentication settings, enable Email login.
5. To enable Google login, configure Google as an OAuth provider in Supabase Auth.
6. Copy `.env.example` to `.env`.
7. Add your Supabase URL and anon/publishable key.
8. Install dependencies and run the app:

```bash
npm install
npm run dev
```

## Make your account an admin

After signing in once, go to the Supabase SQL Editor and run:

```sql
update public.profiles
set role = 'admin'
where email = 'your-email@example.com';
```

Then log out and log in again. The Admin Dashboard link will appear in the menu.

## Logo placeholder

Add your real logo file to:

```text
public/images/branding/quenrol-logo.png
```

Then update this line in `src/data/static.ts`:

```ts
export const LOGO_IMAGE_SRC = "/images/branding/quenrol-logo.png";
```

## Developer photo placeholders

Add developer photos to:

```text
public/images/developers/mcbryan.jpg
public/images/developers/jilian.jpg
public/images/developers/angel.jpg
```

Then update the `photo` fields in `src/data/static.ts`.

## Database notes

The schema contains:

- `profiles`
- `offices`
- `transactions`
- `tickets`
- `messages`
- `feedback`
- `audit_logs`
- `ticket_queue_view`

Important RPC functions:

- `create_ticket`
- `confirm_presence_ticket`
- `cancel_ticket`
- `undo_cancel_ticket`
- `admin_call_next`
- `admin_set_ticket_status`

## Suggested pilot

Start with one office, such as Registrar or Enrollment. Test ticket generation, admin actions, chat, presence confirmation, notification settings, and no-show undo before a full campus launch.
