import { AnimatePresence, motion } from "framer-motion";
import { CircleHelp, Info, LayoutDashboard, LogOut, MonitorSmartphone, Settings, UserRound, UsersRound, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import type { Profile } from "../types";

type MenuDrawerProps = {
  open: boolean;
  profile: Profile | null;
  onClose: () => void;
  onLogout: () => void;
};

const baseLinks = [
  { to: "/", label: "Queue", icon: MonitorSmartphone },
  { to: "/profile", label: "Profile", icon: UserRound },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/about", label: "About the app", icon: Info },
  { to: "/developers", label: "Developers / About us", icon: UsersRound },
  { to: "/help", label: "Help", icon: CircleHelp }
];

export function MenuDrawer({ open, profile, onClose, onLogout }: MenuDrawerProps) {
  const links = profile?.role === "admin"
    ? [{ to: "/admin", label: "Admin Dashboard", icon: LayoutDashboard }, ...baseLinks]
    : baseLinks;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.button
            className="scrim"
            aria-label="Close menu"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.aside
            className="drawer"
            initial={{ x: "100%", opacity: 0.4 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0.3 }}
            transition={{ type: "spring", stiffness: 220, damping: 26 }}
          >
            <div className="drawerHeader">
              <div>
                <strong>Menu</strong>
                <small>{profile?.full_name || profile?.email || "Welcome"}</small>
              </div>
              <button className="iconButton" onClick={onClose} type="button" aria-label="Close menu"><X size={20} /></button>
            </div>
            <nav className="drawerNav" onClick={onClose}>
              {links.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} className={({ isActive }) => `drawerLink ${isActive ? "active" : ""}`}>
                  <Icon size={20} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
            <button className="dangerSubtle" type="button" onClick={onLogout}>
              <LogOut size={18} />
              Log out
            </button>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
