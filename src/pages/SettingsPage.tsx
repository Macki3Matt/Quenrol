import { FormEvent, useEffect, useState } from "react";
import { Bell, Moon, Save, SunMedium } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { NotificationSettings, Profile } from "../types";

type SettingsPageProps = {
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  toast: (title: string, description?: string, tone?: "success" | "error" | "info" | "warning") => void;
};

const defaultSettings: NotificationSettings = {
  notifyWhenSlotsAway: 5,
  showNowServing: true,
  showEstimatedWait: true,
  showPeopleAhead: true,
  browserPush: false
};

export function SettingsPage({ profile, refreshProfile, toast }: SettingsPageProps) {
  const [theme, setTheme] = useState<"light" | "dark" | "system">("system");
  const [settings, setSettings] = useState<NotificationSettings>(defaultSettings);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setTheme(profile.theme || "system");
    setSettings({ ...defaultSettings, ...profile.notification_settings, notifyWhenSlotsAway: profile.preferred_threshold || 5 });
  }, [profile?.id]);

  async function requestPermission() {
    if (!("Notification" in window)) {
      toast("Browser notifications unavailable", "This browser does not support notification permission.", "warning");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      setSettings({ ...settings, browserPush: true });
      toast("Notifications enabled", "Quenrol can show calm browser reminders.", "success");
    } else {
      setSettings({ ...settings, browserPush: false });
      toast("Notifications not enabled", "You can still use in-app reminders.", "info");
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!profile) return;
    setLoading(true);
    const { error } = await supabase.from("profiles").update({
      theme,
      preferred_threshold: settings.notifyWhenSlotsAway,
      notification_settings: settings
    }).eq("id", profile.id);
    setLoading(false);
    if (error) toast("Settings not saved", error.message, "error");
    else {
      await refreshProfile();
      toast("Settings saved", "Your personalization was updated.", "success");
    }
  }

  return (
    <main className="pageFlow settingsPage">
      <section className="liquidCard pageHeroSmall">
        <p className="eyebrow"><Bell size={16} /> Settings</p>
        <h1>Customize Quenrol calmly.</h1>
        <p>Choose the amount of information and reminders that make you feel prepared, not overwhelmed.</p>
      </section>

      <form className="glassCard settingsGrid" onSubmit={save}>
        <section>
          <h2>Appearance</h2>
          <div className="segmentedControl">
            <button type="button" className={theme === "light" ? "selected" : ""} onClick={() => setTheme("light")}><SunMedium size={16} /> Light</button>
            <button type="button" className={theme === "dark" ? "selected" : ""} onClick={() => setTheme("dark")}><Moon size={16} /> Dark</button>
            <button type="button" className={theme === "system" ? "selected" : ""} onClick={() => setTheme("system")}>System</button>
          </div>
        </section>

        <section>
          <h2>Notification timing</h2>
          <div className="choiceCards">
            {[5, 10, 20].map((value) => (
              <button key={value} type="button" className={settings.notifyWhenSlotsAway === value ? "selected" : ""} onClick={() => setSettings({ ...settings, notifyWhenSlotsAway: value })}>
                <strong>{value}</strong>
                <span>slots away</span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2>What should the alert show?</h2>
          <label className="switchRow"><input type="checkbox" checked={settings.showNowServing} onChange={(event) => setSettings({ ...settings, showNowServing: event.target.checked })} /> Current serving ticket</label>
          <label className="switchRow"><input type="checkbox" checked={settings.showEstimatedWait} onChange={(event) => setSettings({ ...settings, showEstimatedWait: event.target.checked })} /> Estimated waiting time</label>
          <label className="switchRow"><input type="checkbox" checked={settings.showPeopleAhead} onChange={(event) => setSettings({ ...settings, showPeopleAhead: event.target.checked })} /> People ahead</label>
          <label className="switchRow"><input type="checkbox" checked={settings.browserPush} onChange={(event) => setSettings({ ...settings, browserPush: event.target.checked })} /> Browser push reminders</label>
          <button className="ghostButton" type="button" onClick={requestPermission}><Bell size={17} /> Request notification permission</button>
        </section>

        <button className="primaryButton wide" type="submit" disabled={loading}><Save size={17} /> {loading ? "Saving..." : "Save settings"}</button>
      </form>
    </main>
  );
}
