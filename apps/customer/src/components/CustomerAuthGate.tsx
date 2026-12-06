import { useEffect, useState, type FormEvent } from "react";



import { onAuthStateChanged, type User } from "firebase/auth";
import {
  getCustomerProfile,
  saveCustomerProfile,
  signInWithGoogle,
  signOutUser,
  subscribeAppAppearance,
} from "@kampong-tenga/firebase";
import { auth, db } from "../lib/firebase";
import "./CustomerAuthGate.css";

type ProfileForm = {
  displayName: string;
  phoneNumber: string;
  address: string;
  addressLabel: string;
};

const emptyForm: ProfileForm = {
  displayName: "",
  phoneNumber: "",
  address: "",
  addressLabel: "Rumah",
};

export default function CustomerAuthGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [logoUrl, setLogoUrl] = useState("");
  const [checking, setChecking] = useState(true);
  const [profileComplete, setProfileComplete] = useState(false);
  const [form, setForm] = useState<ProfileForm>(emptyForm);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    return subscribeAppAppearance(
      db,
      (appearance) => setLogoUrl(appearance.logoUrl),
      (error) => console.error("Gagal memuat logo aplikasi:", error),
    );
  }, []);

  useEffect(() => {
    return onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setProfileComplete(false);
      setError("");
      setMessage("");

      if (!currentUser) {
        setForm(emptyForm);
        setChecking(false);
        return;
      }

      setChecking(true);

      try {
        const profile = await getCustomerProfile(db, currentUser.uid);

        const nextForm: ProfileForm = {
          displayName: profile?.displayName || currentUser.displayName || "",
          phoneNumber: profile?.phoneNumber || "",
          address: profile?.address || "",
          addressLabel: profile?.addressLabel || "Rumah",
        };

        setForm(nextForm);



        const complete = Boolean(
          nextForm.displayName.trim() &&
          nextForm.phoneNumber.trim() &&
          nextForm.address.trim() &&
          nextForm.addressLabel.trim()
        );

        if (complete && profile) {
          localStorage.setItem(
            "kampong-tenga-customer-profile",
            JSON.stringify({
              displayName: profile.displayName,
              phoneNumber: profile.phoneNumber,
              address: profile.address,
              addressLabel: profile.addressLabel,
            }),
          );
          setProfileComplete(true);
        }
      } catch (err) {
        console.error("Gagal memuat profil pelanggan:", err);
        setError(
          "Profil belum dapat dimuat. Periksa koneksi internet dan coba lagi.",
        );
      } finally {
        setChecking(false);
      }
    });
  }, []);

  function updateField(field: keyof ProfileForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleGoogleLogin() {
    setLoading(true);
    setError("");

    try {
      await signInWithGoogle(auth);
    } catch (err) {
      console.error("Google Sign-In gagal:", err);
      setError(
        "Login Google gagal. Silakan coba lagi atau periksa konfigurasi Firebase.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    setLoading(true);
    setError("");

    try {
      localStorage.removeItem("kampong-tenga-customer-profile");
      await signOutUser(auth);
    } catch (err) {
      console.error("Logout gagal:", err);
      setError("Tidak dapat keluar dari akun. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user) return;

    const displayName = form.displayName.trim();
    const phoneNumber = form.phoneNumber.trim();
    const address = form.address.trim();
    const addressLabel = form.addressLabel.trim();

    if (!displayName || !phoneNumber || !address || !addressLabel) {
      setError("Semua kolom profil wajib diisi.");
      return;
    }

    const normalizedPhone = phoneNumber.replace(/[^\d+]/g, "");
    const phoneDigits = normalizedPhone.replace(/\D/g, "");

    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      setError("Nomor HP tidak valid. Periksa kembali nomor yang dimasukkan.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      await saveCustomerProfile(db, user.uid, {
        displayName,
        phoneNumber: normalizedPhone,
        address,
        addressLabel,

      });

      localStorage.setItem(
        "kampong-tenga-customer-profile",
        JSON.stringify({
          displayName,
          phoneNumber: normalizedPhone,
          address,
          addressLabel,
        }),
      );

      setProfileComplete(true);
    } catch (err) {
      console.error("Gagal menyimpan profil:", err);
      setError(
        "Profil gagal disimpan. Pastikan Firestore Rules terbaru sudah dipublikasikan dan koneksi internet tersedia.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <div className="customer-auth-loading">
        <div className="customer-auth-spinner" />
        <strong>Kampong Tenga</strong>
        <span>Memeriksa akun...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="customer-auth-page">
        <div className="customer-auth-card customer-login-card">
          <div className="customer-auth-brand">
            <div className="customer-auth-logo">{logoUrl ? <img src={logoUrl} alt="Logo Kampong Tenga" /> : <span>K</span>}</div>
          </div>

          <div className="customer-auth-heading">
            <span className="customer-auth-eyebrow">SELAMAT DATANG</span>
            <h1>Pesan makanan favoritmu</h1>
            <p>Login untuk memesan makanan favoritmu dan menikmati layanan pengantaran Kampong Tenga.</p>
          </div>

          {error && <div className="customer-auth-error" role="alert">{error}</div>}

          <button
            className="customer-google-button"
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
          >
            <span className="customer-google-icon">
              <svg viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 38.01 46.98 31.82 46.98 24.55Z"/>
              <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19Z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.9 2.3-8.18 2.3-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/>
              </svg>
            </span>
            <span>{loading ? "Menghubungkan..." : "Lanjutkan dengan Google"}</span>
          </button>

          <p className="customer-auth-footnote">
            Dengan masuk, kamu dapat menyimpan alamat dan melihat pesanan melalui akunmu.
          </p>
        </div>
      </div>
    );
  }

  if (!profileComplete) {
    return (
      <div className="customer-auth-page">
        <div className="customer-auth-card customer-profile-card">
          <div className="customer-auth-brand">
            <div className="customer-auth-logo">{logoUrl ? <img src={logoUrl} alt="Logo Kampong Tenga" /> : <span>K</span>}</div>
          </div>

          <div className="customer-auth-heading">
            <span className="customer-auth-eyebrow">SATU LANGKAH LAGI</span>
            <h1>Lengkapi profilmu</h1>
            <p>Informasi ini diperlukan agar pesanan dapat diantar ke alamat yang benar.</p>
          </div>

          <div className="customer-signed-in">
            <span className="customer-avatar">
              {(user.displayName || user.email || "P").charAt(0).toUpperCase()}
            </span>
            <div>
              <strong>{user.displayName || "Akun Google"}</strong>
              <span>{user.email}</span>
            </div>
            <button type="button" onClick={handleSignOut} disabled={loading}>
              Keluar
            </button>
          </div>

          {error && <div className="customer-auth-error" role="alert">{error}</div>}
          {message && <div className="customer-auth-message" role="status">{message}</div>}

          <form className="customer-profile-form" onSubmit={handleSaveProfile}>
            <label>
              Nama lengkap <span>*</span>
              <input
                value={form.displayName}
                onChange={(event) => updateField("displayName", event.target.value)}
                placeholder="Masukkan nama lengkap"
                maxLength={100}
                autoComplete="name"
                required
              />
            </label>

            <label>
              Nomor HP aktif <span>*</span>
              <input
                type="tel"
                value={form.phoneNumber}
                onChange={(event) => updateField("phoneNumber", event.target.value)}
                placeholder="Contoh: 081234567890"
                maxLength={20}
                autoComplete="tel"
                required
              />
              <small>Nomor ini digunakan kurir untuk menghubungimu. Tidak ada OTP SMS.</small>
            </label>

            <label>
              Alamat pengantaran <span>*</span>
            </label>

            <label>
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

            <label>
              Alamat lengkap <span>*</span>
              <textarea
                value={form.address}
                onChange={(event) => updateField("address", event.target.value)}
                placeholder="Nama jalan, dusun, RT/RW, desa, patokan rumah..."
                rows={4}
                maxLength={1000}
                required
              />
            </label>



            <button
              className="customer-profile-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? "Menyimpan profil..." : "Simpan dan lanjutkan"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}









