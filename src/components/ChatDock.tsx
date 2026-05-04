import { FormEvent, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, Send, X } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { Message, Profile, QueueTicket } from "../types";

type ChatDockProps = {
  profile: Profile | null;
  activeTicket: QueueTicket | null;
  toast: (title: string, description?: string, tone?: "success" | "error" | "info" | "warning") => void;
};

export function ChatDock({ profile, activeTicket, toast }: ChatDockProps) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string>("");

  const isAdmin = profile?.role === "admin";
  const title = useMemo(() => isAdmin ? "Admin Messages" : "Ask the queue officer", [isAdmin]);
  const userThreads = useMemo(() => Array.from(new Set(messages.map((message) => message.user_id).filter(Boolean))) as string[], [messages]);
  const visibleMessages = useMemo(() => isAdmin && selectedUserId ? messages.filter((message) => message.user_id === selectedUserId) : messages, [isAdmin, selectedUserId, messages]);

  useEffect(() => {
    if (!profile) return;
    let ignore = false;
    const load = async () => {
      const query = supabase.from("messages").select("*").order("created_at", { ascending: true }).limit(50);
      const { data, error } = isAdmin
        ? await query
        : await query.or(`user_id.eq.${profile.id},sender_id.eq.${profile.id}`);
      if (!ignore) {
        if (error) toast("Chat unavailable", error.message, "error");
        else {
          const rows = (data || []) as Message[];
          setMessages(rows);
          if (isAdmin && !selectedUserId) {
            const firstUser = rows.find((message) => message.user_id)?.user_id;
            if (firstUser) setSelectedUserId(firstUser);
          }
        }
      }
    };
    load();
    const channel = supabase.channel(`messages-${profile.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => load())
      .subscribe();
    return () => {
      ignore = true;
      supabase.removeChannel(channel);
    };
  }, [profile?.id, isAdmin]);

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    if (!profile || !body.trim()) return;
    setLoading(true);
    const { error } = await supabase.from("messages").insert({
      ticket_id: activeTicket?.id ?? null,
      user_id: isAdmin ? (selectedUserId || null) : profile.id,
      sender_id: profile.id,
      sender_role: profile.role,
      body: body.trim()
    });
    setLoading(false);
    if (error) toast("Message not sent", error.message, "error");
    else setBody("");
  }

  if (!profile) return null;

  return (
    <div className="chatDock">
      <AnimatePresence>
        {open && (
          <motion.section
            className="chatPanel glassCard"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
          >
            <div className="chatHeader">
              <div>
                <strong>{title}</strong>
                <small>{activeTicket ? `Ticket ${activeTicket.ticket_code}` : "General query"}</small>
              </div>
              <button className="iconButton mini" type="button" onClick={() => setOpen(false)} aria-label="Close chat"><X size={16} /></button>
            </div>
            {isAdmin && userThreads.length > 0 && (
              <select className="threadSelect" value={selectedUserId} onChange={(event) => setSelectedUserId(event.target.value)} aria-label="Select user conversation">
                {userThreads.map((userId) => <option key={userId} value={userId}>User {userId.slice(0, 8)}</option>)}
              </select>
            )}
            <div className="chatMessages">
              {visibleMessages.length === 0 ? (
                <div className="emptyState compact">No messages yet. Start with a short question.</div>
              ) : visibleMessages.map((message) => (
                <div key={message.id} className={`messageBubble ${message.sender_id === profile.id ? "mine" : "theirs"}`}>
                  <span>{message.sender_role === "admin" ? "Admin" : "User"}</span>
                  <p>{message.body}</p>
                </div>
              ))}
            </div>
            <form onSubmit={sendMessage} className="chatForm">
              <input
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="Type your question..."
                maxLength={500}
              />
              <button className="primaryIcon" type="submit" disabled={loading || !body.trim()} aria-label="Send message"><Send size={18} /></button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
      <button className="chatFab" type="button" onClick={() => setOpen((value) => !value)} aria-label="Open chat">
        <MessageCircle size={24} />
      </button>
    </div>
  );
}
