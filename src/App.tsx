import { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { AnimatePresence, motion } from "framer-motion";
import { TopBar } from "./components/TopBar";
import { MenuDrawer } from "./components/MenuDrawer";
import { ToastHost } from "./components/ToastHost";
import { ChatDock } from "./components/ChatDock";
import { ConfirmDialog, ConfirmState } from "./components/ConfirmDialog";
import { Login } from "./pages/Login";
import { UserHome } from "./pages/UserHome";
import { TicketPage } from "./pages/TicketPage";
import { AdminDashboard } from "./pages/AdminDashboard";
import { ProfilePage } from "./pages/ProfilePage";
import { SettingsPage } from "./pages/SettingsPage";
import { AboutPage } from "./pages/AboutPage";
import { DevelopersPage } from "./pages/DevelopersPage";
import { HelpPage } from "./pages/HelpPage";
import { DisplayBoard } from "./pages/DisplayBoard";
import { supabase } from "./lib/supabase";
import type { Profile, QueueTicket, ToastMessage } from "./types";
import "./styles.css";

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeTicket, setActiveTicket] = useState<QueueTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  const toast = (title: string, description?: string, tone: "success" | "error" | "info" | "warning" = "info", actionLabel?: string, onAction?: () => void) => {
    const id = crypto.randomUUID();
    setToasts((items) => [...items, { id, title, description, tone, actionLabel, onAction }]);
    window.setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), actionLabel ? 12000 : 5200);
  };

  async function ensureProfile(currentSession: Session) {
    const user = currentSession.user;
    const fullName = (user.user_metadata?.full_name as string | undefined) || (user.user_metadata?.name as string | undefined) || user.email?.split("@")[0] || "Quenrol User";
    const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    if (!error && data) {
      setProfile(data as Profile);
      return data as Profile;
    }
    const { data: inserted, error: insertError } = await supabase.from("profiles").upsert({
      id: user.id,
      email: user.email,
      full_name: fullName,
      role: "user",
      notification_settings: {
        notifyWhenSlotsAway: 5,
        showNowServing: true,
        showEstimatedWait: true,
        showPeopleAhead: true,
        browserPush: false
      }
    }).select("*").single();
    if (insertError) {
      toast("Profile setup failed", insertError.message, "error");
      return null;
    }
    setProfile(inserted as Profile);
    return inserted as Profile;
  }

  async function refreshProfile() {
    const { data: authData } = await supabase.auth.getSession();
    if (!authData.session) return;
    await ensureProfile(authData.session);
  }

  async function refreshActiveTicket() {
    const { data: authData } = await supabase.auth.getSession();
    if (!authData.session) {
      setActiveTicket(null);
      return;
    }
    const { data, error } = await supabase
      .from("ticket_queue_view")
      .select("*")
      .eq("user_id", authData.session.user.id)
      .in("status", ["waiting", "called", "in_service", "held"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) {
      toast("Ticket refresh failed", error.message, "error");
      return;
    }
    setActiveTicket((data || null) as QueueTicket | null);
  }

  useEffect(() => {
    let ignore = false;
    async function boot() {
      const { data } = await supabase.auth.getSession();
      if (ignore) return;
      setSession(data.session);
      if (data.session) {
        await ensureProfile(data.session);
        await refreshActiveTicket();
      }
      setLoading(false);
    }
    boot();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (newSession) {
        ensureProfile(newSession).then(() => refreshActiveTicket());
      } else {
        setProfile(null);
        setActiveTicket(null);
      }
    });
    return () => {
      ignore = true;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!profile?.id) return;
    const channel = supabase.channel(`active-ticket-${profile.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tickets", filter: `user_id=eq.${profile.id}` }, () => refreshActiveTicket())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [profile?.id]);

  useEffect(() => {
    const root = document.documentElement;
    const nextTheme = profile?.theme || "system";
    const dark = nextTheme === "dark" || (nextTheme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    root.dataset.theme = dark ? "dark" : "light";
  }, [profile?.theme]);

  async function logout() {
    setMenuOpen(false);
    await supabase.auth.signOut();
    toast("Logged out", "You can log in again anytime.", "info");
    navigate("/");
  }

  const protectedRoutes = useMemo(() => (
    <Routes>
      <Route path="/" element={<UserHome profile={profile} activeTicket={activeTicket} refreshActiveTicket={refreshActiveTicket} toast={toast} />} />
      <Route path="/ticket" element={<TicketPage profile={profile} activeTicket={activeTicket} refreshActiveTicket={refreshActiveTicket} toast={toast} confirm={(state) => setConfirmState(state)} />} />
      <Route path="/profile" element={<ProfilePage profile={profile} refreshProfile={refreshProfile} toast={toast} />} />
      <Route path="/settings" element={<SettingsPage profile={profile} refreshProfile={refreshProfile} toast={toast} />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/developers" element={<DevelopersPage />} />
      <Route path="/help" element={<HelpPage />} />
      <Route path="/display" element={<DisplayBoard />} />
      <Route path="/admin" element={profile?.role === "admin" ? <AdminDashboard toast={toast} confirm={(state) => setConfirmState(state)} /> : <Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  ), [profile, activeTicket]);

  if (loading) {
    return (
      <div className="appLoading">
        <div className="spinner" />
        <p>Preparing Quenrol...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <Login toast={toast} />
        <ToastHost toasts={toasts} dismiss={(id) => setToasts((items) => items.filter((item) => item.id !== id))} />
      </>
    );
  }

  return (
    <div className="appShell">
      <div className="ambientBlob one" />
      <div className="ambientBlob two" />
      <TopBar profile={profile} onMenu={() => setMenuOpen(true)} onProfile={() => navigate("/profile")} />
      <AnimatePresence mode="wait">
        <motion.div key={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
          {protectedRoutes}
        </motion.div>
      </AnimatePresence>
      <MenuDrawer open={menuOpen} profile={profile} onClose={() => setMenuOpen(false)} onLogout={logout} />
      <ChatDock profile={profile} activeTicket={activeTicket} toast={toast} />
      <ToastHost toasts={toasts} dismiss={(id) => setToasts((items) => items.filter((item) => item.id !== id))} />
      <ConfirmDialog state={confirmState} onCancel={() => setConfirmState(null)} />
    </div>
  );
}

export default function App() {
  return <AppContent />;
}
