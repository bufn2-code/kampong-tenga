
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { FormEvent } from "react";

import {
  getAdminUsers,
  getAdminInvitations,
  createAdminInvitation,
  setAdminActiveStatus,
  setAdminPermissions,
  revokeAdminAccess,
  normalizeAdminEmail,
  ALL_ADMIN_PERMISSIONS,
  DEFAULT_ADMIN_PERMISSIONS,
  type AdminUser,
  type AdminInvitation,
  type AdminPermission,
} from "@kampong-tenga/firebase";

import { db } from "../lib/firebase";
import { useNotification } from "../components/feedback/NotificationProvider";
import ReceiptSettings from "../components/settings/ReceiptSettings";
import "./Settings.css";

type AdminRow = AdminUser & {
  invitationActive: boolean;
};

const permissionDescriptions: Record<AdminPermission, string> = {
  Dashboard: "Melihat ringkasan dan statistik usaha",
  Pesanan: "Melihat serta mengelola pesanan",
  Menu: "Mengelola produk dan informasi menu",
  Kategori: "Mengelola kategori menu",
  Promosi: "Mengelola promosi dan diskon",
  Pelanggan: "Melihat dan mengelola data pelanggan",
};

function formatDate(value: unknown): string {
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(value.toDate());
  }

  return "—";
}

export default function Settings() {
  const { notify, confirm } = useNotification();

  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [invitations, setInvitations] = useState<AdminInvitation[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [processingUid, setProcessingUid] = useState("");
  const [expandedUid, setExpandedUid] = useState("");
  const [permissionDraft, setPermissionDraft] = useState<
    AdminPermission[]
  >([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const [adminData, invitationData] = await Promise.all([
        getAdminUsers(db),
        getAdminInvitations(db),
      ]);

      setAdmins(adminData);
      setInvitations(invitationData);
    } catch (error) {
      console.error("Gagal memuat pengaturan administrator:", error);

      setLoadError(
        "Data administrator gagal dimuat. Periksa koneksi dan hak akses Owner.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const adminRows = useMemo<AdminRow[]>(() => {
    return admins.map((admin) => {
      const invitation = invitations.find(
        (item) =>
          normalizeAdminEmail(item.email) ===
          normalizeAdminEmail(admin.email),
      );

      return {
        ...admin,
        invitationActive: invitation?.isActive === true,
      };
    });
  }, [admins, invitations]);

  const pendingInvitations = useMemo(() => {
    const registeredEmails = new Set(
      admins.map((admin) => normalizeAdminEmail(admin.email)),
    );

    return invitations.filter(
      (invitation) =>
        invitation.isActive &&
        !registeredEmails.has(normalizeAdminEmail(invitation.email)),
    );
  }, [admins, invitations]);

  const ownerCount = admins.filter(
    (admin) => admin.role === "owner" && admin.isActive,
  ).length;

  const activeAdminCount = admins.filter(
    (admin) => admin.role === "admin" && admin.isActive,
  ).length;

  async function handleCreateInvitation(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const normalizedEmail = normalizeAdminEmail(email);

    if (!normalizedEmail) {
      notify(
        "warning",
        "Email belum diisi",
        "Masukkan email Google calon administrator.",
      );
      return;
    }

    const existingAdmin = admins.find(
      (admin) =>
        normalizeAdminEmail(admin.email) === normalizedEmail,
    );

    if (existingAdmin) {
      notify(
        "warning",
        "Administrator sudah terdaftar",
        existingAdmin.isActive
          ? "Email ini sudah memiliki akses administrator aktif."
          : "Akun ini sudah terdaftar tetapi nonaktif. Gunakan tombol Aktifkan pada daftar administrator.",
      );
      return;
    }

    setSaving(true);

    try {
      const ownerUid =
        admins.find((admin) => admin.role === "owner")?.uid ?? "";

      if (!ownerUid) {
        throw new Error("Akun Owner tidak ditemukan.");
      }

      await createAdminInvitation(
        db,
        normalizedEmail,
        ownerUid,
        DEFAULT_ADMIN_PERMISSIONS,
      );

      setEmail("");

      notify(
        "success",
        "Undangan berhasil dibuat",
        `Email ${normalizedEmail} sekarang dapat digunakan untuk login Google sebagai Admin Operasional.`,
      );

      await loadData();
    } catch (error) {
      console.error("Gagal membuat undangan admin:", error);

      notify(
        "error",
        "Undangan gagal dibuat",
        error instanceof Error
          ? error.message
          : "Periksa koneksi dan hak akses Owner, lalu coba kembali.",
      );
    } finally {
      setSaving(false);
    }
  }

  function togglePermission(permission: AdminPermission) {
    setPermissionDraft((current) => {
      if (current.includes(permission)) {
        return current.filter((item) => item !== permission);
      }

      return [...current, permission];
    });
  }

  function openPermissions(admin: AdminUser) {
    if (expandedUid === admin.uid) {
      setExpandedUid("");
      setPermissionDraft([]);
      return;
    }

    setExpandedUid(admin.uid);
    setPermissionDraft([...admin.permissions]);
  }

  async function handleSavePermissions(admin: AdminUser) {
    if (permissionDraft.length === 0) {
      notify(
        "warning",
        "Hak akses belum dipilih",
        "Pilih minimal satu menu untuk Admin.",
      );
      return;
    }

    const accepted = await confirm({
      title: "Simpan hak akses?",
      message: `Hak akses untuk ${admin.email} akan diperbarui. Perubahan akan berlaku saat akun Admin memuat ulang sesi aksesnya.`,
      confirmLabel: "Simpan",
      cancelLabel: "Batal",
      variant: "primary",
    });

    if (!accepted) return;

    setProcessingUid(admin.uid);

    try {
      await setAdminPermissions(db, admin.uid, permissionDraft);

      notify(
        "success",
        "Hak akses diperbarui",
        `Hak akses ${admin.email} berhasil disimpan.`,
      );

      setExpandedUid("");
      setPermissionDraft([]);

      await loadData();
    } catch (error) {
      console.error("Gagal menyimpan hak akses:", error);

      notify(
        "error",
        "Gagal menyimpan hak akses",
        error instanceof Error
          ? error.message
          : "Periksa koneksi dan Firestore Rules.",
      );
    } finally {
      setProcessingUid("");
    }
  }

  async function handleToggleAdmin(admin: AdminUser) {
    if (admin.role !== "admin") return;

    const nextStatus = !admin.isActive;

    const accepted = await confirm({
      title: nextStatus
        ? "Aktifkan administrator?"
        : "Nonaktifkan administrator?",
      message: nextStatus
        ? `Akun ${admin.email} akan mendapatkan kembali akses sesuai hak akses yang telah ditentukan.`
        : `Akun ${admin.email} akan kehilangan akses ke panel administrator.`,
      confirmLabel: nextStatus ? "Aktifkan" : "Nonaktifkan",
      cancelLabel: "Batal",
      variant: nextStatus ? "primary" : "danger",
    });

    if (!accepted) return;

    setProcessingUid(admin.uid);

    try {
      await setAdminActiveStatus(db, admin.uid, nextStatus);

      notify(
        "success",
        nextStatus ? "Akses diaktifkan" : "Akses dinonaktifkan",
        `Status administrator ${admin.email} berhasil diperbarui.`,
      );

      await loadData();
    } catch (error) {
      console.error("Gagal mengubah status administrator:", error);

      notify(
        "error",
        "Gagal mengubah akses",
        "Periksa koneksi dan hak akses Owner, lalu coba kembali.",
      );
    } finally {
      setProcessingUid("");
    }
  }

  async function handleRevoke(
    emailAddress: string,
    uid?: string,
  ) {
    const accepted = await confirm({
      title: "Cabut akses administrator?",
      message: `Akses ${emailAddress} akan dinonaktifkan dan undangannya tidak dapat digunakan lagi. Tindakan ini dapat diberikan kembali oleh Owner melalui undangan baru.`,
      confirmLabel: "Cabut Akses",
      cancelLabel: "Batal",
      variant: "danger",
    });

    if (!accepted) return;

    setProcessingUid(uid ?? emailAddress);

    try {
      await revokeAdminAccess(db, emailAddress, uid);

      notify(
        "success",
        "Akses berhasil dicabut",
        `Akses administrator ${emailAddress} telah dinonaktifkan.`,
      );

      await loadData();
    } catch (error) {
      console.error("Gagal mencabut akses:", error);

      notify(
        "error",
        "Gagal mencabut akses",
        "Periksa koneksi dan data undangan, lalu coba kembali.",
      );
    } finally {
      setProcessingUid("");
    }
  }

  return (
    <div className="page-content kt-settings-page">
      <section className="page-heading kt-settings-heading">
        <div>
          <div className="eyebrow">PREFERENSI SISTEM</div>
          <h1>Pengaturan</h1>
          <p>
            Kelola administrator, hak akses, dan format struk
            Kampong Tenga.
          </p>
        </div>
      </section>

      {/* PENGATURAN STRUK */}
      <ReceiptSettings />

      {/* RINGKASAN ADMINISTRATOR */}
      <section className="kt-settings-summary">
        <div className="surface kt-settings-stat">
          <div className="kt-settings-stat-icon owner">O</div>
          <div>
            <span>Owner Aktif</span>
            <strong>{ownerCount}</strong>
          </div>
        </div>

        <div className="surface kt-settings-stat">
          <div className="kt-settings-stat-icon admin">A</div>
          <div>
            <span>Admin Operasional Aktif</span>
            <strong>{activeAdminCount}</strong>
          </div>
        </div>

        <div className="surface kt-settings-stat">
          <div className="kt-settings-stat-icon invitation">✉</div>
          <div>
            <span>Undangan Menunggu</span>
            <strong>{pendingInvitations.length}</strong>
          </div>
        </div>
      </section>

      {/* DAFTAR ADMIN BARU */}
      <section className="surface kt-settings-card">
        <div className="kt-settings-card-heading">
          <div>
            <h2>Daftarkan Admin Operasional</h2>
            <p>
              Admin baru akan mendapatkan akses awal Dashboard dan Pesanan.
              Hak akses lainnya dapat diatur setelah akun terdaftar.
            </p>
          </div>

          <span className="kt-settings-owner-label">OWNER</span>
        </div>

        <form
          className="kt-admin-invite-form"
          onSubmit={handleCreateInvitation}
        >
          <label htmlFor="admin-invite-email">
            Alamat Email Google
          </label>

          <div className="kt-admin-invite-controls">
            <input
              id="admin-invite-email"
              type="email"
              placeholder="nama@gmail.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              disabled={saving}
            />

            <button
              type="submit"
              className="kt-settings-primary-button"
              disabled={saving || !email.trim()}
            >
              {saving ? "Mendaftarkan..." : "+ Daftarkan Email"}
            </button>
          </div>

          <div className="kt-settings-hint">
            <span>i</span>
            <p>
              Calon admin harus login menggunakan akun Google dengan
              alamat email yang sama dan sudah terverifikasi.
              Akses akan diberikan otomatis setelah login.
            </p>
          </div>
        </form>
      </section>

      {/* ADMINISTRATOR TERDAFTAR */}
      <section className="surface kt-settings-card">
        <div className="kt-settings-card-heading">
          <div>
            <h2>Administrator Terdaftar</h2>
            <p>
              Atur menu yang dapat dibuka oleh setiap Admin Operasional.
            </p>
          </div>

          <span className="kt-settings-count">
            {admins.length} akun
          </span>
        </div>

        {loading ? (
          <div className="kt-settings-state">
            Memuat data administrator...
          </div>
        ) : loadError ? (
          <div className="kt-settings-state error">
            <p>{loadError}</p>

            <button
              type="button"
              className="kt-settings-secondary-button"
              onClick={() => void loadData()}
            >
              Coba Lagi
            </button>
          </div>
        ) : adminRows.length === 0 ? (
          <div className="kt-settings-state">
            Belum ada administrator terdaftar.
          </div>
        ) : (
          <div className="kt-settings-table-wrap">
            <table className="kt-settings-table">
              <thead>
                <tr>
                  <th>EMAIL</th>
                  <th>PERAN</th>
                  <th>STATUS AKSES</th>
                  <th>TERDAFTAR</th>
                  <th className="kt-settings-action-heading">
                    TINDAKAN
                  </th>
                </tr>
              </thead>

              <tbody>
                {adminRows.map((admin) => (
                  <Fragment key={admin.uid}>
                    <tr>
                      <td>
                        <div className="kt-settings-email">
                          <span className="kt-settings-avatar">
                            {admin.role === "owner" ? "O" : "A"}
                          </span>

                          <div>
                            <strong>
                              {admin.email || "Email tidak tersedia"}
                            </strong>

                            <small>
                              {admin.role === "owner"
                                ? "Pemilik sistem"
                                : "Administrator operasional"}
                            </small>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`kt-settings-role ${
                            admin.role === "owner" ? "owner" : "admin"
                          }`}
                        >
                          {admin.role === "owner"
                            ? "Owner"
                            : "Admin Operasional"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`kt-settings-status ${
                            admin.isActive ? "active" : "inactive"
                          }`}
                        >
                          <span />
                          {admin.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>

                      <td className="kt-settings-date">
                        {formatDate(admin.createdAt)}
                      </td>

                      <td>
                        {admin.role === "owner" ? (
                          <span className="kt-settings-protected">
                            Akses penuh
                          </span>
                        ) : (
                          <div className="kt-settings-row-actions">
                            <button
                              type="button"
                              className="kt-settings-permission-button"
                              disabled={processingUid === admin.uid}
                              onClick={() => openPermissions(admin)}
                            >
                              {expandedUid === admin.uid
                                ? "Tutup Pengaturan"
                                : "Atur Hak Akses"}
                            </button>

                            <button
                              type="button"
                              className={`kt-settings-action-button ${
                                admin.isActive ? "deactivate" : "activate"
                              }`}
                              disabled={processingUid === admin.uid}
                              onClick={() =>
                                void handleToggleAdmin(admin)
                              }
                            >
                              {processingUid === admin.uid
                                ? "Memproses..."
                                : admin.isActive
                                  ? "Nonaktifkan"
                                  : "Aktifkan"}
                            </button>

                            <button
                              type="button"
                              className="kt-settings-revoke-button"
                              disabled={processingUid === admin.uid}
                              onClick={() =>
                                void handleRevoke(admin.email, admin.uid)
                              }
                            >
                              Cabut
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>

                    {admin.role === "admin" &&
                      expandedUid === admin.uid && (
                        <tr>
                          <td colSpan={5}>
                            <div className="kt-admin-permission-panel">
                              <div className="kt-admin-permission-heading">
                                <div>
                                  <strong>Hak Akses Admin</strong>
                                  <p>
                                    Pilih menu yang dapat diakses oleh{" "}
                                    {admin.email}.
                                  </p>
                                </div>

                                <span>
                                  {permissionDraft.length} dari{" "}
                                  {ALL_ADMIN_PERMISSIONS.length} menu
                                </span>
                              </div>

                              <div className="kt-admin-permission-grid">
                                {ALL_ADMIN_PERMISSIONS.map((permission) => (
                                  <label
                                    className="kt-admin-permission-option"
                                    key={permission}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={permissionDraft.includes(
                                        permission,
                                      )}
                                      onChange={() =>
                                        togglePermission(permission)
                                      }
                                    />

                                    <span className="kt-admin-permission-check" />

                                    <span className="kt-admin-permission-copy">
                                      <strong>{permission}</strong>
                                      <small>
                                        {permissionDescriptions[permission]}
                                      </small>
                                    </span>
                                  </label>
                                ))}
                              </div>

                              <div className="kt-admin-permission-footer">
                                <button
                                  type="button"
                                  className="kt-settings-secondary-button"
                                  onClick={() =>
                                    setPermissionDraft([
                                      ...DEFAULT_ADMIN_PERMISSIONS,
                                    ])
                                  }
                                >
                                  Atur Default
                                </button>

                                <button
                                  type="button"
                                  className="kt-settings-primary-button"
                                  disabled={
                                    processingUid === admin.uid ||
                                    permissionDraft.length === 0
                                  }
                                  onClick={() =>
                                    void handleSavePermissions(admin)
                                  }
                                >
                                  {processingUid === admin.uid
                                    ? "Menyimpan..."
                                    : "Simpan Hak Akses"}
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* UNDANGAN ADMIN */}
      <section className="surface kt-settings-card">
        <div className="kt-settings-card-heading">
          <div>
            <h2>Undangan Admin</h2>
            <p>
              Email yang sudah didaftarkan tetapi belum menyelesaikan
              login pertama.
            </p>
          </div>

          <span className="kt-settings-count">
            {pendingInvitations.length} menunggu
          </span>
        </div>

        {loading ? (
          <div className="kt-settings-state">
            Memuat data undangan...
          </div>
        ) : pendingInvitations.length === 0 ? (
          <div className="kt-settings-state">
            Tidak ada undangan yang menunggu.
          </div>
        ) : (
          <div className="kt-settings-invitation-list">
            {pendingInvitations.map((invitation) => (
              <div
                className="kt-settings-invitation"
                key={invitation.email}
              >
                <div className="kt-settings-invitation-icon">✉</div>

                <div className="kt-settings-invitation-copy">
                  <strong>{invitation.email}</strong>

                  <span>
                    Undangan aktif · {formatDate(invitation.createdAt)}
                  </span>

                  <span>
                    Hak akses: {invitation.permissions.join(", ")}
                  </span>
                </div>

                <span className="kt-settings-status waiting">
                  <span />
                  Menunggu login
                </span>

                <button
                  type="button"
                  className="kt-settings-revoke-button"
                  disabled={processingUid === invitation.email}
                  onClick={() =>
                    void handleRevoke(invitation.email)
                  }
                >
                  {processingUid === invitation.email
                    ? "Memproses..."
                    : "Batalkan"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* KETERANGAN AKSES */}
      <section className="kt-settings-note">
        <strong>Ketentuan akses administrator</strong>

        <p>
          Owner memiliki akses penuh ke seluruh fitur. Admin Operasional
          hanya dapat membuka menu yang dicentang oleh Owner. Profil
          Administrator tersedia untuk semua akun aktif. Pengelolaan
          administrator dan pengaturan struk hanya dapat dilakukan
          oleh Owner.
        </p>
      </section>

      <footer className="page-footer">
        <span>© {new Date().getFullYear()} Kampong Tenga</span>
        <span>Restaurant Management System</span>
      </footer>
    </div>
  );
}
