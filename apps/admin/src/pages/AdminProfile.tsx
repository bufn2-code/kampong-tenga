
import type { User } from "firebase/auth";
import Icon from "../components/common/Icon";
import { useNotification } from "../components/feedback/NotificationProvider";
import "./AdminProfile.css";

type Props = {
  user: User;
  onLogout: () => void;
};

export default function AdminProfile({
  user,
  onLogout,
}: Props) {
  const { notify } = useNotification();

  const displayName = user.displayName || "Administrator";
  const initial = displayName.charAt(0).toUpperCase();

  async function copyUid() {
    try {
      await navigator.clipboard.writeText(user.uid);

      notify(
        "success",
        "Firebase UID berhasil disalin",
        "UID administrator telah disalin ke clipboard."
      );
    } catch {
      notify(
        "error",
        "UID gagal disalin",
        "Browser tidak mengizinkan akses clipboard. Silakan salin UID secara manual."
      );
    }
  }

  return (
    <div className="page-content">
      <section className="page-heading">
        <div>
          <div className="eyebrow">PENGELOLAAN AKUN</div>
          <h1>Profil Administrator</h1>
          <p>
            Informasi akun yang digunakan untuk mengelola
            Kampong Tenga.
          </p>
        </div>
      </section>

      <section className="profile-layout">
        <div className="surface profile-main-card">
          <div className="profile-cover" />

          <div className="profile-main-content">
            <div className="profile-avatar">
              {user.photoURL ? (
                <img src={user.photoURL} alt={displayName} />
              ) : (
                <span>{initial}</span>
              )}
            </div>

            <div className="profile-identity">
              <div>
                <h2>{displayName}</h2>
                <p>{user.email || "Email tidak tersedia"}</p>
              </div>

              <span className="profile-role">
                <Icon name="check" size={14} />
                Owner
              </span>
            </div>

            <div className="profile-divider" />

            <div className="profile-section-heading">
              <div>
                <h3>Informasi akun</h3>
                <p>Informasi dasar akun administrator.</p>
              </div>
            </div>

            <div className="profile-information">
              <div className="profile-info-item">
                <span>Nama administrator</span>
                <strong>{displayName}</strong>
              </div>

              <div className="profile-info-item">
                <span>Alamat email</span>
                <strong>{user.email || "Tidak tersedia"}</strong>
              </div>

              <div className="profile-info-item">
                <span>Metode autentikasi</span>
                <strong>Google Sign-In</strong>
              </div>

              <div className="profile-info-item">
                <span>Peran akun</span>
                <strong>Owner</strong>
              </div>

              <div className="profile-info-item profile-info-full">
                <span>Firebase UID</span>
                <div className="profile-uid">
                  <code>{user.uid}</code>
                  <button
                    type="button"
                    className="outline-button"
                    onClick={copyUid}
                  >
                    <Icon name="check" size={15} />
                    Salin UID
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside className="profile-side-card surface">
          <div className="profile-security-icon">
            <Icon name="check" size={23} />
          </div>

          <h3>Akses administrator aktif</h3>

          <p>
            Akun ini telah berhasil melewati verifikasi
            akses administrator dan dapat menggunakan
            panel pengelolaan Kampong Tenga.
          </p>

          <div className="profile-security-status">
            <span />
            Akun terverifikasi
          </div>

          <div className="profile-divider" />

          <button
            type="button"
            className="profile-logout-button"
            onClick={onLogout}
          >
            Keluar dari akun
          </button>
        </aside>
      </section>

      <footer className="page-footer">
        <span>© 2026 Kampong Tenga</span>
        <span>Restaurant Management System</span>
      </footer>
    </div>
  );
}
