import { FormEvent, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Bell, Building2, Clock3, FileText, Sparkles, TicketCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { STUDENT_TYPES, USER_CATEGORIES } from "../data/static";
import type { Office, Profile, QueueTicket, TransactionType } from "../types";
import { StatusPill } from "../components/StatusPill";

type UserHomeProps = {
  profile: Profile | null;
  activeTicket: QueueTicket | null;
  refreshActiveTicket: () => Promise<void>;
  toast: (title: string, description?: string, tone?: "success" | "error" | "info" | "warning") => void;
};

export function UserHome({ profile, activeTicket, refreshActiveTicket, toast }: UserHomeProps) {
  const navigate = useNavigate();
  const [offices, setOffices] = useState<Office[]>([]);
  const [transactions, setTransactions] = useState<TransactionType[]>([]);
  const [selectedOffice, setSelectedOffice] = useState("");
  const [selectedTransaction, setSelectedTransaction] = useState("");
  const [category, setCategory] = useState(profile?.user_category || "Student");
  const [studentType, setStudentType] = useState("Regular Student");
  const [concern, setConcern] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function load() {
      const [{ data: officeRows, error: officeError }, { data: transactionRows, error: transactionError }] = await Promise.all([
        supabase.from("offices").select("*").order("name"),
        supabase.from("transactions").select("*").order("name")
      ]);
      if (officeError || transactionError) {
        toast("Could not load offices", officeError?.message || transactionError?.message, "error");
        return;
      }
      setOffices((officeRows || []) as Office[]);
      setTransactions((transactionRows || []) as TransactionType[]);
      if (officeRows?.[0]?.id) setSelectedOffice(officeRows[0].id);
    }
    load();
  }, []);

  useEffect(() => {
    const first = transactions.find((item) => item.office_id === selectedOffice);
    setSelectedTransaction(first?.id || "");
  }, [selectedOffice, transactions]);

  const filteredTransactions = useMemo(
    () => transactions.filter((item) => item.office_id === selectedOffice),
    [transactions, selectedOffice]
  );

  const selectedOfficeMeta = offices.find((office) => office.id === selectedOffice);

  async function createTicket(event: FormEvent) {
    event.preventDefault();
    if (!selectedOffice || !selectedTransaction) {
      toast("Complete the form", "Select an office and transaction type first.", "warning");
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.rpc("create_ticket", {
      office_input: selectedOffice,
      transaction_input: selectedTransaction,
      student_type_input: studentType,
      concern_input: concern.trim() || null,
      source_input: "online"
    });
    setLoading(false);
    if (error) {
      toast("Ticket not created", error.message, "error");
      return;
    }
    await refreshActiveTicket();
    toast("Ticket created", `Your ticket is ${(data as QueueTicket)?.ticket_code || "ready"}.`, "success");
    navigate("/ticket");
  }

  return (
    <main className="pageFlow">
      <section className="welcomeGrid">
        <motion.div className="liquidCard heroPanel" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <p className="eyebrow"><Sparkles size={16} /> Calm queueing for ISU Roxas</p>
          <h1>Get your ticket without the stressful line.</h1>
          <p>Choose your office, transaction type, and concern. Quenrol will keep your status clear and safe.</p>
          {activeTicket && (
            <button className="primaryButton" type="button" onClick={() => navigate("/ticket")}>View active ticket <ArrowRight size={18} /></button>
          )}
        </motion.div>

        <motion.div className="glassCard statusPreview" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <div className="cardTitleRow">
            <div>
              <p className="eyebrow"><TicketCheck size={15} /> Active ticket</p>
              <h2>{activeTicket ? activeTicket.ticket_code : "No active ticket"}</h2>
            </div>
            {activeTicket && <StatusPill status={activeTicket.status} />}
          </div>
          {activeTicket ? (
            <div className="miniStats">
              <span><Building2 size={16} /> {activeTicket.office_name}</span>
              <span><Clock3 size={16} /> {activeTicket.estimated_wait_minutes ?? 0} min est.</span>
              <span><Bell size={16} /> {activeTicket.people_ahead ?? 0} ahead</span>
            </div>
          ) : (
            <p className="softText">Create a ticket to see live status, reminders, and admin messages.</p>
          )}
        </motion.div>
      </section>

      <section className="contentGrid twoColumns">
        <motion.form className="glassCard queueForm" onSubmit={createTicket} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="sectionHeader">
            <p className="eyebrow"><FileText size={16} /> Step 1 of 1</p>
            <h2>Office and transaction</h2>
            <p>Clear choices help prevent mistakes and keep the queue moving.</p>
          </div>
          <label>
            User category
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              {USER_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            Office
            <select value={selectedOffice} onChange={(event) => setSelectedOffice(event.target.value)}>
              {offices.map((office) => <option key={office.id} value={office.id}>{office.name}{office.is_open ? "" : " - closed"}</option>)}
            </select>
          </label>
          <label>
            Transaction
            <select value={selectedTransaction} onChange={(event) => setSelectedTransaction(event.target.value)}>
              {filteredTransactions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label>
            Student classification
            <select value={studentType} onChange={(event) => setStudentType(event.target.value)}>
              {STUDENT_TYPES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            Concern or note
            <textarea value={concern} onChange={(event) => setConcern(event.target.value)} placeholder="Example: Document verification, schedule adjustment, payment follow-up" maxLength={240} />
          </label>
          <div className="safeNote">
            <Bell size={18} />
            <span>{selectedOfficeMeta?.announcement || "You can cancel before being served. Disruptive actions ask for confirmation or offer undo."}</span>
          </div>
          <button className="primaryButton wide" type="submit" disabled={loading || !!activeTicket || selectedOfficeMeta?.is_open === false}>
            {activeTicket ? "You already have an active ticket" : loading ? "Creating ticket..." : "Get Ticket"}
          </button>
        </motion.form>

        <motion.aside className="glassCard guidanceCard" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
          <h2>Before you submit</h2>
          <div className="calmList">
            <article>
              <strong>One active ticket</strong>
              <p>Each account can keep only one active ticket per office to prevent queue spamming.</p>
            </article>
            <article>
              <strong>Be near when alerted</strong>
              <p>Use settings to choose whether alerts arrive at 5, 10, or 20 slots away.</p>
            </article>
            <article>
              <strong>Ask admins anytime</strong>
              <p>Tap the chat icon at the lower right for questions about your concern or requirements.</p>
            </article>
          </div>
        </motion.aside>
      </section>
    </main>
  );
}
