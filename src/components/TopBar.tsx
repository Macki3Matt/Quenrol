import { Menu, UserRound } from "lucide-react";
import { LOGO_IMAGE_SRC } from "../data/static";
import type { Profile } from "../types";

type TopBarProps = {
  profile: Profile | null;
  onMenu: () => void;
  onProfile: () => void;
};

export function TopBar({ profile, onMenu, onProfile }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="brandCluster" aria-label="Quenrol home">
        <div className="logoFrame" aria-label="Logo placeholder">
          {LOGO_IMAGE_SRC ? <img src={LOGO_IMAGE_SRC} alt="Quenrol logo" /> : <span>Logo</span>}
        </div>
        <div>
          <strong>Quenrol</strong>
          <small>Smart Queue System</small>
        </div>
      </div>

      <div className="topbarActions">
        <button className="iconButton profileButton" onClick={onProfile} type="button" aria-label="Open profile">
          {profile?.avatar_url ? <img src={profile.avatar_url} alt="Profile" /> : <UserRound size={20} />}
        </button>
        <button className="iconButton" onClick={onMenu} type="button" aria-label="Open menu">
          <Menu size={22} />
        </button>
      </div>
    </header>
  );
}
