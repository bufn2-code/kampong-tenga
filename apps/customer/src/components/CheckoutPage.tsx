import { useEffect, useState, type FormEvent } from "react";
import {
  createCustomerOrder,
  getCustomerProfile,
  saveCustomerProfile,
} from "@kampong-tenga/firebase";
import type {
  CustomerProfile,
  Promotion,
} from "@kampong-tenga/firebase";
import { auth, db } from "../lib/firebase";
import "./CheckoutPage.css";

type CheckoutItem = {
  item: {
    id: string;
    name: string;
    price: number;
  };
  quantity: number;
};

type Props = {
  items: CheckoutItem[];
  promotions: Promotion[];
  onBack: () => void;
  onOrderCreated: () => void;
};

type AddressDraft = {
  displayName: string;
  phoneNumber: string;
  addressLabel: string;
  address: string;
};

const DELIVERY_FEE = 0;

function rupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export default function CheckoutPage({
  items,
  promotions,
  onBack,
  onOrderCreated,
}: Props) {
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState<AddressDraft>({
    displayName: "",
    phoneNumber: "",
    addressLabel: "Rumah",
    address: "",
  });
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [addressMessage, setAddressMessage] = useState("");

  const subtotal = items.reduce(
    (total, entry) => total + entry.item.price * entry.quantity,
    0,
  );

  const today = (() => {
    const now = new Date();
    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");
  })();

  const appliedPromotion = promotions
    .filter((promotion) => {
      if (
        promotion.isActive !== true ||
        !promotion.startDate ||
        !promotion.endDate ||
        promotion.startDate > today ||
        promotion.endDate < today
      ) {
        return false;
      }

      if (promotion.promotionType === "free_shipping") {
        const condition = promotion.freeShippingCondition ?? "none";

        if (condition === "none") return true;

        if (condition === "specific_menu") {
          const selectedIds = promotion.freeShippingMenuIds ?? [];
          return selectedIds.length > 0 &&
            items.some((entry) => selectedIds.includes(entry.item.id));
        }

        if (condition === "minimum_purchase") {
          const minimum = promotion.freeShippingMinPurchase ?? 0;
          return minimum > 0 && subtotal >= minimum;
        }

        return false;
      }

      return (
        subtotal >= promotion.minPurchase &&
        promotion.discountValue > 0 &&
        (promotion.discountType !== "percentage" ||
          promotion.discountValue <= 100)
      );
    })
    .map((promotion) => {
      const isFreeShipping = promotion.promotionType === "free_shipping";

      const calculatedDiscount = isFreeShipping
        ? 0
        : promotion.discountType === "percentage"
          ? Math.round(subtotal * promotion.discountValue / 100)
          : promotion.discountValue;

      return {
        ...promotion,
        discountAmount: Math.min(subtotal, calculatedDiscount),
      };
    })
    .filter((promotion) =>
      promotion.promotionType === "free_shipping" ||
      promotion.discountAmount > 0
    )
    .sort((a, b) => {
      if (a.promotionType === "free_shipping") {
        return b.promotionType === "free_shipping" ? 0 : 1;
      }
      if (b.promotionType === "free_shipping") return -1;
      return b.discountAmount - a.discountAmount;
    })[0] ?? null;

  const isFreeShipping = appliedPromotion?.promotionType === "free_shipping";
  const discountAmount = appliedPromotion?.discountAmount ?? 0;
  const deliveryFee = isFreeShipping ? 0 : DELIVERY_FEE;
  const total = Math.max(0, subtotal - discountAmount) + deliveryFee;

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      const user = auth.currentUser;

      if (!user) {
        setError("Sesi login tidak ditemukan. Silakan masuk kembali.");
        setLoading(false);
        return;
      }

      try {
        const result = await getCustomerProfile(db, user.uid);

        if (!active) return;

        if (!result) {
          setError("Profil pelanggan belum tersedia. Lengkapi profil terlebih dahulu.");
        } else {
          setProfile(result);
        }
      } catch (err) {
        console.error("Gagal memuat profil checkout:", err);
        if (active) {
          setError("Alamat pengantaran gagal dimuat. Silakan coba lagi.");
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

  function startAddressEdit() {
    if (!profile) return;

    setAddressDraft({
      displayName: profile.displayName,
      phoneNumber: profile.phoneNumber,
      addressLabel: profile.addressLabel || "Rumah",
      address: profile.address,
    });
    setAddressMessage("");
    setError("");
    setEditingAddress(true);
  }

  function cancelAddressEdit() {
    setEditingAddress(false);
    setAddressMessage("");
    if (profile) {
      setAddressDraft({
        displayName: profile.displayName,
        phoneNumber: profile.phoneNumber,
        addressLabel: profile.addressLabel || "Rumah",
        address: profile.address,
      });
    }
  }

  async function handleSaveAddress() {
    setError("");
    setAddressMessage("");

    const user = auth.currentUser;

    if (!user || !profile) {
      setError("Profil pelanggan tidak ditemukan. Silakan masuk kembali.");
      return;
    }

    const displayName = addressDraft.displayName.trim();
    const phoneNumber = addressDraft.phoneNumber.trim();
    const addressLabel = addressDraft.addressLabel.trim();
    const address = addressDraft.address.trim();

    if (!displayName || !phoneNumber || !addressLabel || !address) {
      setError("Nama, nomor HP, label, dan alamat wajib diisi.");
      return;
    }

    setSavingAddress(true);

    try {
      await saveCustomerProfile(db, user.uid, {
        displayName,
        phoneNumber,
        addressLabel,
        address,

      });

      setProfile({
        ...profile,
        displayName,
        phoneNumber,
        addressLabel,
        address,
      });

      setEditingAddress(false);
      setAddressMessage("Alamat pengantaran berhasil diperbarui.");
    } catch (err) {
      console.error("Gagal menyimpan alamat:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Alamat gagal disimpan. Silakan coba kembali.",
      );
    } finally {
      setSavingAddress(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const user = auth.currentUser;

    if (!user) {
      setError("Sesi login berakhir. Silakan masuk kembali.");
      return;
    }

    if (!profile) {
      setError("Profil pelanggan belum tersedia.");
      return;
    }

    if (editingAddress || savingAddress) {
      setError("Simpan atau batalkan perubahan alamat terlebih dahulu.");
      return;
    }

    if (items.length === 0) {
      setError("Keranjang masih kosong.");
      return;
    }

    setSaving(true);

    try {
      await createCustomerOrder(db, {
        customerId: user.uid,
        customer: profile.displayName,
        phone: profile.phoneNumber,
        address: profile.address,
        addressLabel: profile.addressLabel,

        notes,
        deliveryFee: DELIVERY_FEE,
        promotion: appliedPromotion
          ? {
              id: appliedPromotion.id,
              name: appliedPromotion.name,
              promotionType: appliedPromotion.promotionType ?? "discount",
              discountType: appliedPromotion.discountType,
              discountValue: appliedPromotion.discountValue,
              minPurchase: appliedPromotion.minPurchase,
              freeShippingCondition: appliedPromotion.freeShippingCondition,
              freeShippingMenuIds: appliedPromotion.freeShippingMenuIds,
              freeShippingMinPurchase: appliedPromotion.freeShippingMinPurchase,
              startDate: appliedPromotion.startDate,
              endDate: appliedPromotion.endDate,
              isActive: appliedPromotion.isActive,
            }
          : null,
        items: items.map(({ item, quantity }) => ({
          menuItemId: item.id,
          name: item.name,
          quantity,
          price: item.price,
        })),
      });

      onOrderCreated();
    } catch (err) {
      console.error("Gagal membuat pesanan:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Pesanan gagal dibuat. Silakan coba kembali.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="checkout-page">
        <div className="checkout-loading">
          <span className="checkout-loading-indicator" />
          Memuat informasi pengantaran...
        </div>
      </section>
    );
  }

  return (
    <section className="checkout-page">
      <header className="checkout-app-header">
        <button type="button" onClick={onBack} className="checkout-back" aria-label="Kembali">
          <span aria-hidden="true">‹</span>
        </button>
        <div>
          <span className="checkout-eyebrow">KAMPONG TENGA</span>
          <h1>Checkout</h1>
        </div>
      </header>

      <div className="checkout-intro">
        <p>Periksa pesanan sebelum dikirim ke alamat tujuan.</p>
      </div>

      {error && (
        <div className="checkout-alert" role="alert">
          <span aria-hidden="true">!</span>
          {error}
        </div>
      )}

      {addressMessage && (
        <div className="checkout-success" role="status">
          <span aria-hidden="true">✓</span>
          {addressMessage}
        </div>
      )}

      {items.length === 0 ? (
        <div className="checkout-empty">
          <div className="checkout-empty-icon">🛒</div>
          <h2>Keranjang masih kosong</h2>
          <p>Tambahkan menu sebelum melanjutkan checkout.</p>
          <button type="button" onClick={onBack}>Kembali ke menu</button>
        </div>
      ) : (
        <form className="checkout-layout" onSubmit={handleSubmit}>
          <div className="checkout-main">
            <section className="checkout-card">
              <div className="checkout-section-heading">
                <div className="checkout-section-icon">⌖</div>
                <div>
                  <h2>Alamat pengantaran</h2>
                  <p>Tujuan pesananmu</p>
                </div>
                {profile && !editingAddress && (
                  <button type="button" className="checkout-edit-button" onClick={startAddressEdit}>
                    Ubah
                  </button>
                )}
              </div>

              {profile && !editingAddress && (
                <div className="checkout-address">
                  <span className="checkout-address-label">{profile.addressLabel}</span>
                  <h3>{profile.displayName}</h3>
                  <p>{profile.address}</p>
                  <div className="checkout-phone">
                    <span aria-hidden="true">☎</span>
                    {profile.phoneNumber}
                  </div>
                </div>
              )}

              {profile && editingAddress && (
                <div className="checkout-address-editor">
                  <label>
                    Nama penerima
                    <input
                      type="text"
                      value={addressDraft.displayName}
                      onChange={(event) => setAddressDraft((current) => ({
                        ...current,
                        displayName: event.target.value,
                      }))}
                      maxLength={100}
                      autoComplete="name"
                      placeholder="Nama penerima"
                    />
                  </label>

                  <label>
                    Nomor HP
                    <input
                      type="tel"
                      value={addressDraft.phoneNumber}
                      onChange={(event) => setAddressDraft((current) => ({
                        ...current,
                        phoneNumber: event.target.value,
                      }))}
                      maxLength={25}
                      autoComplete="tel"
                      placeholder="Nomor HP aktif"
                    />
                  </label>

                  <label>
                    Label alamat
                    <select
                      value={addressDraft.addressLabel}
                      onChange={(event) => setAddressDraft((current) => ({
                        ...current,
                        addressLabel: event.target.value,
                      }))}
                    >
                      {!["Rumah", "Kantor", "Lainnya"].includes(addressDraft.addressLabel) && (
                        <option value={addressDraft.addressLabel}>{addressDraft.addressLabel}</option>
                      )}
                      <option value="Rumah">Rumah</option>
                      <option value="Kantor">Kantor</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </label>

                  <label>
                    Alamat lengkap
                    <textarea
                      value={addressDraft.address}
                      onChange={(event) => setAddressDraft((current) => ({
                        ...current,
                        address: event.target.value,
                      }))}
                      maxLength={1000}
                      rows={3}
                      autoComplete="street-address"
                      placeholder="Nama jalan, RT/RW, desa, patokan..."
                    />
                  </label>

                  <div className="checkout-address-actions">
                    <button type="button" className="checkout-cancel-button" onClick={cancelAddressEdit} disabled={savingAddress}>
                      Batal
                    </button>
                    <button type="button" className="checkout-save-button" onClick={() => void handleSaveAddress()} disabled={savingAddress}>
                      {savingAddress ? "Menyimpan..." : "Simpan Alamat"}
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section className="checkout-card">
              <div className="checkout-section-heading">
                <div className="checkout-section-icon">▤</div>
                <div>
                  <h2>Rincian pesanan</h2>
                  <p>{items.length} jenis menu</p>
                </div>
              </div>

              <div className="checkout-items">
                {items.map(({ item, quantity }) => (
                  <div className="checkout-item" key={item.id}>
                    <div className="checkout-item-info">
                      <strong>{item.name}</strong>
                      <span>{quantity} × {rupiah(item.price)}</span>
                    </div>
                    <strong className="checkout-item-price">{rupiah(item.price * quantity)}</strong>
                  </div>
                ))}
              </div>
            </section>

            <section className="checkout-card">
              <div className="checkout-section-heading">
                <div className="checkout-section-icon">✎</div>
                <div>
                  <h2>Catatan pesanan</h2>
                  <p>Tambahan instruksi untuk driver atau toko</p>
                </div>
              </div>
              <textarea
                className="checkout-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Contoh: letakkan di depan rumah..."
                maxLength={1000}
                rows={3}
              />
            </section>

            <section className="checkout-card checkout-payment-info">
              <div className="checkout-section-heading">
                <div className="checkout-section-icon">Rp</div>
                <div>
                  <h2>Metode pembayaran</h2>
                  <p>Belum dibayar</p>
                </div>
              </div>
              <p className="checkout-payment-description">
                Metode pembayaran akan dikonfirmasi sesuai kebijakan toko.
              </p>
            </section>
          </div>

          <section className="checkout-summary">
            <h2>Ringkasan pembayaran</h2>

            <div className="checkout-summary-row">
              <span>Subtotal menu</span>
              <strong>{rupiah(subtotal)}</strong>
            </div>

            {appliedPromotion && !isFreeShipping && (
              <div className="checkout-summary-row checkout-discount-row">
                <span>Diskon promo ({appliedPromotion.name})</span>
                <strong>-{rupiah(discountAmount)}</strong>
              </div>
            )}

            <div className="checkout-summary-row">
              <span>Biaya pengantaran</span>
              <strong>{isFreeShipping ? "Gratis" : rupiah(deliveryFee)}</strong>
            </div>

            {appliedPromotion && (
              <p className="checkout-promo-note">
                <span>Promo berhasil diterapkan:</span>
                {" "}{appliedPromotion.name}
                {isFreeShipping && " — Gratis Ongkir"}
              </p>
            )}

            <p className="checkout-fee-note">
              Biaya pengantaran saat ini masih sementara Rp0 dan belum merupakan tarif resmi.
            </p>

            <div className="checkout-summary-total">
              <span>Total pembayaran</span>
              <strong>{rupiah(total)}</strong>
            </div>
          </section>

          <div className="checkout-bottom-bar">
            <div className="checkout-bottom-total">
              <span>Total pesanan</span>
              <strong>{rupiah(total)}</strong>
            </div>
            <button
              className="checkout-submit"
              type="submit"
              disabled={saving || savingAddress || editingAddress || !profile || items.length === 0}
            >
              {saving
                ? "Membuat pesanan..."
                : editingAddress
                  ? "Simpan alamat dahulu"
                  : "Buat Pesanan"}
              {!saving && !editingAddress && <span aria-hidden="true">›</span>}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}