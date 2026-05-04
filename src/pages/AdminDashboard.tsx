import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, BellRing, CheckCircle2, CirclePause, LayoutDashboard, Megaphone, RotateCcw, UserX } from "lucide-react";
import type { ConfirmState } from "../components/ConfirmDialog";
import { StatusPill } from "../components/StatusPill";
import { supabase } from "../lib/supabase";
import type { Office, QueueTicket } from "../types";

type AdminDashboardProps = {
  toast: (title: string, description?: string, tone?: "success" | "error" | "info" | "warning", actionLabel?: string, onAction?: () => void) => void;
  confirm: (state: ConfirmState) => void;
};

export function AdminDashboard({ toast, confirm }: AdminDashboardProps) {
  const [offices, setOffices] = useState<Office[]>([]);
  const [officeId, setOfficeId] = useState("");
  const [tickets, setTickets] = useState<QueueTicket[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadOffices() {
    const { data, error } = await supabase.from("offices").select("*").order("name");
    if (error) toast("Could not load offices", error.message, "error");
    else {
      setOffices((data || []) as Office[]);
      if (!officeId && data?.[0]?.id) setOfficeId(data[0].id);
    }
  }

  async function loadTickets(targetOffice = officeId) {
    if (!targetOffice) return;
    const { data, error } = await supabase
      .from("ticket_queue_view")
      .select("*")
      .eq("office_id", targetOffice)
      .in("status", ["waiting", "called", "in_service", "held"])
      .order("priority", { ascending: false })
      .order("created_at", { ascending: true });
    if (error) toast("Could not load queue", error.message, "error");
    else setTickets((data || []) as QueueTicket[]);
  }

  useEffect(() => { loadOffices(); }, []);

  useEffect(() => {
    const office = offices.find((item) => item.id === officeId);
    setAnnouncement(office?.announcement || "");
    loadTickets(officeId);
    if (!officeId) return;
    const channel = supabase.channel(`admin-office-${officeId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tickets", filter: `office_id=eq.${officeId}` }, () => loadTickets(officeId))
      .on("postgres_changes", { event: "*", schema: "public", table: "offices", filter: `id=eq.${officeId}` }, () => { loadOffices(); loadTickets(officeId); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [officeId, offices.length]);

  const selectedOffice = offices.find((office) => office.id === officeId);
  const currentServing = tickets.find((ticket) => ticket.status === "called" || ticket.status === "in_service");
  const waitingCount = tickets.filter((ticket) => ticket.status === "waiting").length;
  const heldCount = tickets.filter((ticket) => ticket.status === "held").length;

  function askCallNext() {
    confirm({
      open: true,
      title: "Call next ticket?",
      description: "This updates the user's live ticket page and public display. Make sure the counter is ready.",
      confirmLabel: "Call next",
      onConfirm: callNext
    });
  }

  async function callNext() {
    if (!officeId) return;
    setLoading(true);
    const { data, error } = await supabase.rpc("admin_call_next", { office_input: officeId });
    setLoading(false);
    if (error) toast("Could not call next", error.message, "error");
    else {
      const called = data as QueueTicket;
      toast("Now serving", `${called.ticket_code} has been called.`, "success");
      loadTickets();
    }
  }

  async function setTicketStatus(ticket: QueueTicket, status: string) {
    setLoading(true);
    const previousStatus = ticket.status;
    const { error } = await supabase.rpc("admin_set_ticket_status", {
      ticket_input: ticket.id,
      status_input: status
    });
    setLoading(false);
    if (error) {
      toast("Action failed", error.message, "error");
      return;
    }
    toast(
      "Ticket updated",
      `${ticket.ticket_code} changed to ${status.replace("_", " ")}.`,
      status === "no_show" ? "warning" : "success",
      "Undo",
      async () => {
        const { error: undoError } = await supabase.rpc("admin_set_ticket_status", {
          ticket_input: ticket.id,
          status_input: previousStatus
        });
        if (undoError) toast("Undo failed", undoError.message, "error");
        else {
          toast("Action undone", `${ticket.ticket_code} restored to ${previousStatus}.`, "info");
          loadTickets();
        }
      }
    );
    loadTickets();
  }

  async function saveAnnouncement() {
    if (!officeId) return;
    const { error } = await supabase.from("offices").update({ announcement }).eq("id", officeId);
    if (error) toast("Announcement not saved", error.message, "error");
    else toast("Announcement posted", "Users will see this in their queue screens.", "success");
  }

  const nextFive = useMemo(() => tickets.filter((ticket) => ticket.status === "waiting").slice(0, 5), [tickets]);

  return (
    <main className="pageFlow adminPage">
      <section className="adminHeader liquidCard">
        <div>
          <p className="eyebrow"><LayoutDashboard size={16} /> Queue Officer Dashboard</p>
          <h1>{selectedOffice?.name || "Admin Counter Panel"}</h1>
          <p>Call, hold, complete, and restore tickets with clear feedback and undo support.</p>
        </div>
        <div className="adminControls">
          <label>
            Office
            <select value={officeId} onChange={(event) => setOfficeId(event.target.value)}>
              {offices.map((office) => <option key={office.id} value={office.id}>{office.name}</option>)}
            </select>
          </label>
          <button className="primaryButton" type="button" onClick={askCallNext} disabled={loading || waitingCount === 0}>Call Next</button>
        </div>
      </section>

      <section className="adminStats">
        <article className="glassCard"><span>Serving</span><strong>{currentServing?.ticket_code || "None"}</strong></article>
        <article className="glassCard"><span>Waiting</span><strong>{waitingCount}</strong></article>
        <article className="glassCard"><span>Held</span><strong>{heldCount}</strong></article>
      </section>

      <section className="contentGrid twoColumns">
        <motion.div className="glassCard" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="sectionHeader rowBetween">
            <div>
              <p className="eyebrow"><BellRing size={16} /> Next 5 ticket codes</p>
              <h2>Live queue</h2>
            </div>
            <button className="ghostButton" type="button" onClick={() => loadTickets()}><RotateCcw size={16} /> Refresh</button>
          </div>
          <div className="queueList">
            {tickets.length === 0 ? <div className="emptyState">No active tickets in this office.</div> : tickets.map((ticket) => (
              <article key={ticket.id} className="queueItem">
                <div>
                  <strong>{ticket.ticket_code}</strong>
                  <span>{ticket.transaction_name || "Transaction"} • {ticket.student_type || "User"}</span>
                  {ticket.concern && <small>{ticket.concern}</small>}
                </div>
                <StatusPill status={ticket.status} />
                <div className="queueActions">
                  <button type="button" className="ghostButton miniButton" onClick={() => setTicketStatus(ticket, "held")}><CirclePause size={15} /> Hold</button>
                  <button type="button" className="ghostButton miniButton" onClick={() => setTicketStatus(ticket, "completed")}><CheckCircle2 size={15} /> Done</button>
                  <button type="button" className="dangerSubtle miniButton" onClick={() => setTicketStatus(ticket, "no_show")}><UserX size={15} /> No-show</button>
                </div>
              </article>
            ))}
          </div>
        </motion.div>

        <motion.aside className="glassCard" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <div className="sectionHeader">
            <p className="eyebrow"><Megaphone size={16} /> Public announcements</p>
            <h2>Calm instructions</h2>
            <p>Post concise reminders that reduce repeated questions and help users prepare documents.</p>
          </div>
          <textarea value={announcement} onChange={(event) => setAnnouncement(event.target.value)} placeholder="Example: Please prepare your student ID and enrollment form." maxLength={240} />
          <button className="primaryButton wide" type="button" onClick={saveAnnouncement}>Save Announcement</button>
          <div className="safeNote warning">
            <AlertTriangle size={18} />
            <span>No-show and completion actions have an undo option, but staff should still verify before clicking.</span>
          </div>
          <h3>Preview</h3>
          <div className="previewList">
            {nextFive.map((ticket) => <span key={ticket.id}>{ticket.ticket_code}</span>)}
          </div>
        </motion.aside>
      </section>
    </main>
  );
}
