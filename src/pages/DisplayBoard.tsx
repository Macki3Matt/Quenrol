import { useEffect, useState } from "react";
import { MonitorSmartphone } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { Office, QueueTicket } from "../types";

export function DisplayBoard() {
  const [offices, setOffices] = useState<Office[]>([]);
  const [officeId, setOfficeId] = useState("");
  const [tickets, setTickets] = useState<QueueTicket[]>([]);

  async function loadOffices() {
    const { data } = await supabase.from("offices").select("*").order("name");
    setOffices((data || []) as Office[]);
    if (!officeId && data?.[0]?.id) setOfficeId(data[0].id);
  }

  async function loadTickets() {
    if (!officeId) return;
    const { data } = await supabase
      .from("ticket_queue_view")
      .select("*")
      .eq("office_id", officeId)
      .in("status", ["waiting", "called", "in_service"])
      .order("created_at", { ascending: true })
      .limit(8);
    setTickets((data || []) as QueueTicket[]);
  }

  useEffect(() => { loadOffices(); }, []);
  useEffect(() => {
    loadTickets();
    if (!officeId) return;
    const channel = supabase.channel(`display-${officeId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tickets", filter: `office_id=eq.${officeId}` }, () => loadTickets())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [officeId]);

  const office = offices.find((item) => item.id === officeId);
  const serving = tickets.find((ticket) => ticket.status === "called" || ticket.status === "in_service");

  return (
    <main className="displayBoard">
      <header>
        <div><p className="eyebrow"><MonitorSmartphone size={18} /> Public Display Board</p><h1>{office?.name || "Quenrol"}</h1></div>
        <select value={officeId} onChange={(event) => setOfficeId(event.target.value)}>{offices.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select>
      </header>
      <section className="displayServing liquidCard"><span>Now Serving</span><strong>{serving?.ticket_code || "---"}</strong><p>{office?.announcement || "Please monitor your ticket and be ready when called."}</p></section>
      <section className="displayNext glassCard"><h2>Next Tickets</h2>{tickets.filter((ticket) => ticket.status === "waiting").slice(0, 6).map((ticket) => <div key={ticket.id}>{ticket.ticket_code}</div>)}</section>
    </main>
  );
}
