import { FormEvent, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Chrome, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { supabase } from "../lib/supabase";
import { LOGO_IMAGE_SRC } from "../data/static";

type LoginProps = {
  toast: (title: string, description?: string, tone?: "success" | "error" | "info" | "warning") => void;
};

export function Login({ toast }: LoginProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleEmail(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    const payload = { email, password };
    const { error } = mode === "login"
      ? await supabase.auth.signInWithPassword(payload)
      : await supabase.auth.signUp({
          ...payload,
          options: { data: { full_name: fullName || email.split("@")[0] } }
        });
    setLoading(false);
    if (error) toast(mode === "login" ? "Login failed" : "Sign up failed", error.message, "error");
    else toast(mode === "login" ? "Welcome back" : "Check your inbox", mode === "login" ? "You are now signed in." : "Confirm your email if your Supabase project requires it.", "success");
  }

  async function handleGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin }
    });
    if (error) toast("Google login failed", error.message, "error");
  }

  return (
    <main className="loginPage">
      <motion.section
        className="loginHero liquidCard"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
      >
        <div className="heroGlow" />
        <div className="logoMark large">
          {LOGO_IMAGE_SRC ? <img src={LOGO_IMAGE_SRC} alt="Quenrol logo" /> : <span>Q</span>}
        </div>
        <p className="eyebrow">ISU Roxas queue companion</p>
        <h1>Line up calmly. Track your turn clearly.</h1>
        <p>
          Get a digital ticket, follow real-time queue status, and receive reminders before your turn without crowding the office area.
        </p>
        <div className="trustRow">
          <span><ShieldCheck size={16} /> Privacy-safe tickets</span>
          <span><ArrowRight size={16} /> Real-time updates</span>
        </div>
      </motion.section>

      <motion.section
        className="authCard glassCard"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, delay: 0.08 }}
      >
        <div className="authHeader">
          <h2>{mode === "login" ? "Log in" : "Create account"}</h2>
          <p>Email or Google sign-in for users and admins.</p>
        </div>
        <button type="button" className="googleButton" onClick={handleGoogle}>
          <Chrome size={18} /> Continue with Google
        </button>
        <div className="divider"><span>or use email</span></div>
        <form onSubmit={handleEmail} className="stackForm">
          {mode === "signup" && (
            <label>
              Full name
              <div className="inputWithIcon">
                <Mail size={18} />
                <input value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your name" autoComplete="name" />
              </div>
            </label>
          )}
          <label>
            Email address
            <div className="inputWithIcon">
              <Mail size={18} />
              <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="name@example.com" required autoComplete="email" />
            </div>
          </label>
          <label>
            Password
            <div className="inputWithIcon">
              <LockKeyhole size={18} />
              <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" minLength={6} placeholder="At least 6 characters" required autoComplete={mode === "login" ? "current-password" : "new-password"} />
            </div>
          </label>
          <button className="primaryButton wide" type="submit" disabled={loading}>{loading ? "Please wait..." : mode === "login" ? "Log in" : "Create account"}</button>
        </form>
        <button className="linkButton center" type="button" onClick={() => setMode(mode === "login" ? "signup" : "login") }>
          {mode === "login" ? "Need an account? Sign up" : "Already have an account? Log in"}
        </button>
      </motion.section>
    </main>
  );
}
