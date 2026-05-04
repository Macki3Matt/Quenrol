import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { BellRing, CheckCircle2, Clock3, Megaphone, RotateCcw, ShieldAlert, Ticket, UsersRound, XCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { ConfirmState } from "../components/ConfirmDialog";
import { StatusPill } from "../components/StatusPill";
import { supabase } from "../lib/supabase";
import type { Profile, QueueTicket } from "../types";

type TicketPageProps = {
  profile: Profile | null;
  activeTicket: QueueTicket | null;
  refreshActiveTicket: () => Promise<void>;
  toast: (title: string, description?: string, tone?: "success" | "error" | "info" | "warning", actionLabel?: string, onAction?: () => void) => void;
  confirm: (state: ConfirmState) => void;
};

export function TicketPage({ profile, activeTicket, refreshActiveTicket, toast, confirm }: TicketPageProps) {
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<QueueTicket | null>(activeTicket);
  const [loading, setLoading] = useState(false);

  useEffect(() => setTicket(activeTicket), [activeTicket]);

  useEffect(() => {
    if (!activeTicket?.id) return;
    let ignore = false;
    async function loadTicket() {
      const { data, error } = await supabase.from("ticket_queue_view").select("*").eq("id", activeTicket?.id).single();
      if (!ignore) {
        if (error) toast("Could not refresh ticket", error.message, "error");
        else setTicket(data as QueueTicket);
      }
    }
    loadTicket();
    const channel = supabase.channel(`ticket-${activeTicket?.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tickets", filter: `id=eq.${activeTicket?.id}` }, () => loadTicket())
      .on("postgres_changes", { event: "*", schema: "public", table: "offices" }, () => loadTicket())
      .subscribe();
    return () => {
      ignore = true;
      supabase.removeChannel(channel);
    };
  }, [activeTicket?.id]);

  const threshold = profile?.preferred_threshold ?? 5;
  const peopleAhead = ticket?.people_ahead ?? 0;
  const showNearAlert = ticket?.status === "waiting" && peopleAhead <= threshold;

  useEffect(() => {
    if (!profile?.notification_settings?.browserPush || !showNearAlert || !ticket) return;
    if (Notification.permission !== "granted") return;
    const details = [];
    if (profile.notification_settings.showPeopleAhead) details.push(`${peopleAhead} people ahead`);
    if (profile.notification_settings.showNowServing && ticket.current_serving) details.push(`Now serving ${ticket.current_serving}`);
    if (profile.notification_settings.showEstimatedWait) details.push(`Est. wait ${ticket.estimated_wait_minutes ?? 0} minutes`);
    new Notification(`Quenrol alert: ${ticket.ticket_code}`, { body: details.join(" • ") || "Please be ready near the office." });
  }, [showNearAlert, ticket?.id, peopleAhead]);

  async function confirmPresence() {
    if (!ticket) return;
    setLoading(true);
    const { error } = await supabase.rpc("confirm_presence_ticket", { ticket_input: ticket.id });
    setLoading(false);
    if (error) toast("Presence not confirmed", error.message, "error");
    else {
      toast("Presence confirmed", "The queue officer can see that you are near the office.", "success");
      await refreshActiveTicket();
    }
  }

  function askCancel() {
    if (!ticket) return;
    confirm({
      open: true,
      title: "Cancel this ticket?",
      description: "Only cancel if you no longer need this queue slot. You will get a short Undo option after cancellation.",
      confirmLabel: "Cancel ticket",
      tone: "danger",
      onConfirm: cancelTicket
    });
  }

  async function cancelTicket() {
    if (!ticket) return;
    setLoading(true);
    const targetTicket = ticket;
    const { error } = await supabase.rpc("cancel_ticket", { ticket_input: targetTicket.id, reason_input: "Cancelled by user" });
    setLoading(false);
    if (error) {
      toast("Ticket not cancelled", error.message, "error");
      return;
    }
    setTicket(null);
    await refreshActiveTicket();
    toast(
      "Ticket cancelled",
      "You can undo this for a short time.",
      "warning",
      "Undo",
      async () => {
        const { error: undoError } = await supabase.rpc("undo_cancel_ticket", { ticket_input: targetTicket.id });
        if (undoError) toast("Undo failed", undoError.message, "error");
        else {
          toast("Ticket restored", `${targetTicket.ticket_code} is active again.`, "success");
          await refreshActiveTicket();
          navigate("/ticket");
        }
      }
    );
    navigate("/");
  }

  const progress = useMemo(() => {
    if (!ticket) return 0;
    const ahead = ticket.people_ahead ?? 0;
    return Math.max(8, Math.min(100, 100 - ahead * 10));
  }, [ticket?.people_ahead]);

  if (!ticket) {
    return (
      <main className="pageFlow centerPage">
        <section className="glassCard emptyTicket">
          <Ticket size={36} />
          <h1>No active ticket</h1>
          <p>Create a ticket from the queue page to see your live status.</p>
          <button className="primaryButton" type="button" onClick={() => navigate("/")}>Get a ticket</button>
        </section>
      </main>
    );
  }

  return (
    <main className="pageFlow ticketLayout">
      {showNearAlert && (
        <motion.section className="alertBanner" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <BellRing size={20} />
          <span>You are {peopleAhead} slot{peopleAhead === 1 ? "" : "s"} away. Please head near the office.</span>
        </motion.section>
      )}

      <motion.section className="ticketCard liquidCard" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="ticketTop">
          <div>
            <p className="eyebrow"><Ticket size={16} /> Your Digital Ticket</p>
            <h1>{ticket.ticket_code}</h1>
            <p>{ticket.office_name} • {ticket.transaction_name}</p>
          </div>
          <StatusPill status={ticket.status} />
        </div>

        <div className="progressShell" aria-label="Queue progress">
          <span style={{ width: `${progress}%` }} />
        </div>

        <div className="statGrid">
          <article>
            <Megaphone size={22} />
            <span>Now Serving</span>
            <strong>{ticket.current_serving || "Waiting"}</strong>
          </article>
          <article>
            <UsersRound size={22} />
            <span>People Ahead</span>
            <strong>{ticket.people_ahead ?? 0}</strong>
          </article>
          <article>
            <Clock3 size={22} />
            <span>Estimated Wait</span>
            <strong>{ticket.estimated_wait_minutes ?? 0} min</strong>
          </article>
        </div>

        <div className="ticketActions">
          <button className="primaryButton" type="button" disabled={loading || ticket.presence_confirmed} onClick={confirmPresence}>
            <CheckCircle2 size={18} /> {ticket.presence_confirmed ? "Presence Confirmed" : "Confirm Presence"}
          </button>
          <button className="dangerSubtle" type="button" disabled={loading} onClick={askCancel}>
            <XCircle size={18} /> Cancel Ticket
          </button>
        </div>
      </motion.section>

      <aside className="glassCard safetyPanel">
        <h2><ShieldAlert size={20} /> Safe actions</h2>
        <p>Quenrol asks before disruptive actions and offers undo for cancellation so users feel safe.</p>
        <div className="calmList compactList">
          <article><strong>Status</strong><p>{ticket.status === "called" ? "Please proceed to the office now." : "Wait for your alert before going near the office."}</p></article>
          <article><strong>Presence</strong><p>Confirming presence tells the queue officer that you are ready nearby.</p></article>
          <article><strong>Undo</strong><p>Cancelled tickets can be restored briefly if cancelled by mistake.</p></article>
        </div>
        <button className="ghostButton wide" type="button" onClick={() => refreshActiveTicket()}><RotateCcw size={17} /> Refresh</button>
      </aside>
    </main>
  );
}
