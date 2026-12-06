import { useState } from "react";
import type { User } from "firebase/auth";
import type { PageName } from "../../types";
import type { AdminRole } from "@kampong-tenga/firebase";

type AdminAccountMenuProps = {
  user: User;
  role: AdminRole;
  onLogout: () => void;
  onNavigate: (page: PageName) => void;
};

export default function AdminAccountMenu({
  user,
  role,
  onLogout,
  onNavigate,
}: AdminAccountMenuProps) {
  const [open, setOpen] = useState(false);

  const displayName = user.displayName || "Administrator";
  const initial = displayName.charAt(0).toUpperCase();

  function openProfile() {
    setOpen(false);
    onNavigate("Profil Administrator");
  }

  return (
    <div className="admin-account-menu">
      <button
        type="button"
        className="admin-account-trigger"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <div className="user-avatar">
          {user.photoURL ? (
            <img src={user.photoURL} alt="" />
          ) : (
            initial
          )}
        </div>

        <div className="user-copy">
          <strong>{displayName}</strong>
          <span>
            {role === "owner" ? "Owner" : "Admin Operasional"}
          </span>
        </div>

        <span className="account-chevron">
          {open ? "⌃" : "⌄"}
        </span>
      </button>

      {open && (
        <>
          <button
            type="button"
            className="account-dismiss"
            aria-label="Tutup menu akun"
            onClick={() => setOpen(false)}
          />

          <div className="admin-account-dropdown">
            <div className="account-profile">
              <div className="user-avatar">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="" />
                ) : (
                  initial
                )}
              </div>

              <div>
                <strong>{displayName}</strong>
                <span>{user.email || "Email tidak tersedia"}</span>
              </div>
            </div>

            <div className="account-divider" />

            {role === "owner" && (
              <button
                type="button"
                className="account-menu-item"
                onClick={openProfile}
              >
                <span>◎</span>
                Profil administrator
              </button>
            )}

            <button
              type="button"
              className="account-menu-item logout"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
            >
              <span>↪</span>
              Keluar dari akun
            </button>
          </div>
        </>
      )}
    </div>
  );
}