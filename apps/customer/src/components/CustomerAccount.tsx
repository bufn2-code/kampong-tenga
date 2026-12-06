import { useEffect, useState, type FormEvent } from "react";



import { getCustomerProfile, saveCustomerProfile, signOutUser } from "@kampong-tenga/firebase";

import { auth, db } from "../lib/firebase";
import "./CustomerAccount.css";

type AccountForm = {
  displayName: string;
  phoneNumber: string;
  addressLabel: string;
  address: string;
};


const emptyForm: AccountForm = {
  displayName: "",
  phoneNumber: "",
  addressLabel: "Rumah",
  address: "",
};

export default function CustomerAccount() {
  const [form, setForm] = useState<AccountForm>(emptyForm);




  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      const user = auth.currentUser;

      if (!user) {
        setError("Sesi akun tidak ditemukan. Silakan masuk kembali.");
        setLoading(false);
        return;
      }

      try {
        const result = await getCustomerProfile(db, user.uid);

        if (!active) return;


        setForm({
          displayName: result?.displayName || user.displayName || "",
          phoneNumber: result?.phoneNumber || "",
          addressLabel: result?.addressLabel || "Rumah",
          address: result?.address || "",
        });


      } catch (err) {
        console.error("Gagal memuat profil akun:", err);
        if (active) {
          setError("Profil gagal dimuat. Periksa koneksi internet lalu coba lagi.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, []);

  function updateField(field: keyof AccountForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setSuccess("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const user = auth.currentUser;

    if (!user) {
      setError("Sesi akun berakhir. Silakan masuk kembali.");
      return;
    }

    const displayName = form.displayName.trim();
    const phoneNumber = form.phoneNumber.trim().replace(/[^\d+]/g, "");
    const addressLabel = form.addressLabel.trim();
    const address = form.address.trim();

    if (!displayName || !phoneNumber || !addressLabel || !address) {
      setError("Semua kolom wajib diisi.");
      return;
    }

    const digits = phoneNumber.replace(/\D/g, "");

    if (digits.length < 8 || digits.length > 15) {
      setError("Nomor HP tidak valid. Periksa kembali nomor yang dimasukkan.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await saveCustomerProfile(db, user.uid, {
        displayName,
        phoneNumber,
        addressLabel,
        address,

      });

      const updatedProfile: AccountForm = {
        displayName,
        phoneNumber,
        addressLabel,
        address,
      };

      localStorage.setItem(
        "kampong-tenga-customer-profile",
        JSON.stringify(updatedProfile),
      );

      window.dispatchEvent(
        new CustomEvent("customer-profile-updated", {
          detail: { address },
        }),
      );

      setForm(updatedProfile);

      setSuccess("Profil berhasil diperbarui.");
    } catch (err) {
      console.error("Gagal menyimpan profil akun:", err);
      setError(
        "Profil gagal disimpan. Pastikan Firestore Rules sudah dipublikasikan.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    setLoggingOut(true);
    setError("");

    try {
      await signOutUser(auth);
      localStorage.removeItem("kampong-tenga-customer-profile");
      setShowLogoutConfirm(false);
    } catch (err) {
      console.error("Logout gagal:", err);
      setError("Tidak dapat keluar dari akun. Silakan coba lagi.");
    } finally {
      setLoggingOut(false);
    }
  }

  if (loading) {
    return (
      <section className="account-page">
        <div className="account-loading">Memuat profil akun...</div>
      </section>
    );
  }

  return (
    <section className="account-page">
      <div className="account-page-heading">
        <div>
          <span className="account-eyebrow">PENGATURAN PELANGGAN</span>
          <h1>Akun Saya</h1>
          <p>Kelola informasi dan alamat pengantaranmu.</p>
        </div>
        <div className="account-profile-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" role="img">
            <circle cx="12" cy="8" r="4" />
            <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
          </svg>
        </div>
      </div>

      <div className="account-email-card">
        <div className="account-email-icon">G</div>
        <div>
          <strong>Akun Google</strong>
          <span>{auth.currentUser?.email || "Email tidak tersedia"}</span>
        </div>
        <span className="account-connected">Terhubung</span>
      </div>

      {error && (
        <div className="account-alert account-alert-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="account-alert account-alert-success" role="status">
          {success}
        </div>
      )}

      <form className="account-form-card" onSubmit={handleSubmit}>
        <div className="account-section-title">
          <h2>Informasi pribadi</h2>
          <p>Pastikan nomor HP selalu aktif agar kurir dapat menghubungimu.</p>
        </div>

        <label className="account-field">
          Nama lengkap <span>*</span>
          <input
            value={form.displayName}
            onChange={(event) => updateField("displayName", event.target.value)}
            placeholder="Nama lengkap"
            maxLength={100}
            autoComplete="name"
            required
          />
        </label>

        <label className="account-field">
          Nomor HP <span>*</span>
          <input
            type="tel"
            value={form.phoneNumber}
            onChange={(event) => updateField("phoneNumber", event.target.value)}
            placeholder="Contoh: 081234567890"
            maxLength={20}
            autoComplete="tel"
            required
          />
          <small>Nomor HP ini belum diverifikasi melalui OTP.</small>
        </label>

        <div className="account-section-title account-address-title">
          <h2>Alamat pengantaran</h2>
          <p>Alamat ini digunakan sebagai tujuan pengiriman pesanan.</p>
        </div>

        <label className="account-field">
          Label alamat <span>*</span>
          <select
            value={form.addressLabel}
            onChange={(event) => updateField("addressLabel", event.target.value)}
          >
            <option value="Rumah">Rumah</option>
            <option value="Kantor">Kantor</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </label>

        <label className="account-field">
          Alamat lengkap <span>*</span>
          <textarea
            value={form.address}
            onChange={(event) => updateField("address", event.target.value)}
            placeholder="Nama jalan, dusun, RT/RW, desa, dan patokan rumah..."
            rows={4}
            maxLength={1000}
            required
          />
        </label>



        <div className="account-save-feedback" role="status">{success}</div>
        <button className="account-save-button" type="submit" disabled={saving}>
          {saving ? "Menyimpan perubahan..." : "Simpan Perubahan"}
        </button>
      </form>

      <button
        className="account-logout-button"
        type="button"
        onClick={() => setShowLogoutConfirm(true)}
      >
        Keluar dari akun
      </button>

      {showLogoutConfirm && (
        <div
          className="account-confirm-overlay"
          role="presentation"
          onClick={() => !loggingOut && setShowLogoutConfirm(false)}
        >
          <div
            className="account-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="logout-confirm-title"
            aria-describedby="logout-confirm-description"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="account-confirm-icon">!</div>
            <h2 id="logout-confirm-title">Keluar dari akun?</h2>
            <p id="logout-confirm-description">
              Kamu perlu masuk kembali untuk mengakses akun dan membuat pesanan.
            </p>
            <div className="account-confirm-actions">
              <button
                type="button"
                className="account-confirm-cancel"
                disabled={loggingOut}
                onClick={() => setShowLogoutConfirm(false)}
              >
                Batal
              </button>
              <button
                type="button"
                className="account-confirm-accept"
                disabled={loggingOut}
                onClick={() => void handleSignOut()}
              >
                {loggingOut ? "Memproses..." : "Ya, Keluar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
