import { FormEvent, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CalendarClock, Mail, Phone, Save, UserRound } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { Profile, QueueTicket } from "../types";
import { StatusPill } from "../components/StatusPill";

type ProfilePageProps = {
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  toast: (title: string, description?: string, tone?: "success" | "error" | "info" | "warning") => void;
};

export function ProfilePage({ profile, refreshProfile, toast }: ProfilePageProps) {
  const [form, setForm] = useState({ full_name: "", student_no: "", contact_number: "", user_category: "Student" });
  const [history, setHistory] = useState<QueueTicket[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setForm({
      full_name: profile.full_name || "",
      student_no: profile.student_no || "",
      contact_number: profile.contact_number || "",
      user_category: profile.user_category || "Student"
    });
    async function loadHistory() {
      const { data, error } = await supabase
        .from("ticket_queue_view")
        .select("*")
        .eq("user_id", profile?.id)
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) toast("Could not load history", error.message, "error");
      else setHistory((data || []) as QueueTicket[]);
    }
    loadHistory();
  }, [profile?.id]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!profile) return;
    setLoading(true);
    const { error } = await supabase.from("profiles").update(form).eq("id", profile.id);
    setLoading(false);
    if (error) toast("Profile not saved", error.message, "error");
    else {
      await refreshProfile();
      toast("Profile saved", "Your data was updated successfully.", "success");
    }
  }

  if (!profile) return null;

  return (
    <main className="pageFlow profilePage">
      <section className="profileHero liquidCard">
        <div className="profileAvatar">
          {profile.avatar_url ? <img src={profile.avatar_url} alt="Profile" /> : <UserRound size={40} />}
        </div>
        <div>
          <p className="eyebrow">Profile</p>
          <h1>{profile.full_name || "Quenrol User"}</h1>
          <p>{profile.email}</p>
        </div>
      </section>

      <section className="contentGrid twoColumns">
        <motion.form className="glassCard stackForm" onSubmit={save} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="sectionHeader">
            <h2>Your data</h2>
            <p>Save reusable details for faster future queueing.</p>
          </div>
          <label>Full name<input value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} /></label>
          <label>Student or visitor number<input value={form.student_no} onChange={(event) => setForm({ ...form, student_no: event.target.value })} /></label>
          <label>Contact number<input value={form.contact_number} onChange={(event) => setForm({ ...form, contact_number: event.target.value })} /></label>
          <label>User category<input value={form.user_category} onChange={(event) => setForm({ ...form, user_category: event.target.value })} /></label>
          <button className="primaryButton wide" type="submit" disabled={loading}><Save size={17} /> {loading ? "Saving..." : "Save profile"}</button>
        </motion.form>

        <motion.aside className="glassCard" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <div className="sectionHeader">
            <h2>Account summary</h2>
          </div>
          <div className="profileFacts">
            <span><Mail size={17} /> {profile.email || "No email"}</span>
            <span><Phone size={17} /> {profile.contact_number || "No contact number"}</span>
            <span><CalendarClock size={17} /> Notify at {profile.preferred_threshold} slots away</span>
          </div>
          <h3>Recent tickets</h3>
          <div className="historyList">
            {history.length === 0 ? <div className="emptyState compact">No tickets yet.</div> : history.map((ticket) => (
              <article key={ticket.id}>
                <div>
                  <strong>{ticket.ticket_code}</strong>
                  <span>{ticket.office_name} • {ticket.transaction_name}</span>
                </div>
                <StatusPill status={ticket.status} />
              </article>
            ))}
          </div>
        </motion.aside>
      </section>
    </main>
  );
}
