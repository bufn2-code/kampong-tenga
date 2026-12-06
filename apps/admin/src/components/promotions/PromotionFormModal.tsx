import { useEffect, useState } from "react";
import type {
  Promotion,
  PromotionInput,
  MenuItem,
} from "@kampong-tenga/firebase";

type Props = {
  promotion: Promotion | null;
  menuItems: MenuItem[];
  onClose: () => void;
  onSave: (data: PromotionInput) => Promise<void>;
};

type FormState = {
  name: string;
  description: string;
  promotionType: "discount" | "free_shipping";
  discountType: "percentage" | "fixed";
  discountValue: number;
  minPurchase: number;
  freeShippingCondition: "none" | "specific_menu" | "minimum_purchase";
  freeShippingMenuIds: string[];
  freeShippingMinPurchase: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
};

const emptyForm: FormState = {
  name: "",
  description: "",
  promotionType: "discount",
  discountType: "percentage",
  discountValue: 10,
  minPurchase: 0,
  freeShippingCondition: "none",
  freeShippingMenuIds: [],
  freeShippingMinPurchase: 0,
  startDate: "",
  endDate: "",
  isActive: true,
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID").format(value || 0);
}

function parseRupiah(value: string) {
  return Number(value.replace(/\D/g, "")) || 0;
}

export default function PromotionFormModal({
  promotion,
  menuItems,
  onClose,
  onSave,
}: Props) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!promotion) {
      setForm(emptyForm);
      return;
    }

    setForm({
      name: promotion.name ?? "",
      description: promotion.description ?? "",
      promotionType: promotion.promotionType ?? "discount",
      discountType: promotion.discountType ?? "percentage",
      discountValue: promotion.discountValue ?? 10,
      minPurchase: promotion.minPurchase ?? 0,
      freeShippingCondition: promotion.freeShippingCondition ?? "none",
      freeShippingMenuIds: promotion.freeShippingMenuIds ?? [],
      freeShippingMinPurchase: promotion.freeShippingMinPurchase ?? 0,
      startDate: promotion.startDate ?? "",
      endDate: promotion.endDate ?? "",
      isActive: promotion.isActive ?? true,
    });
  }, [promotion]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function toggleMenu(id: string) {
    setForm((current) => ({
      ...current,
      freeShippingMenuIds: current.freeShippingMenuIds.includes(id)
        ? current.freeShippingMenuIds.filter((item) => item !== id)
        : [...current.freeShippingMenuIds, id],
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Nama promosi wajib diisi.");
      return;
    }

    if (!form.startDate || !form.endDate || form.endDate < form.startDate) {
      setError("Periksa tanggal mulai dan tanggal berakhir promosi.");
      return;
    }

    if (form.promotionType === "discount") {
      if (form.discountValue <= 0) {
        setError("Nilai diskon harus lebih dari nol.");
        return;
      }

      if (form.discountType === "percentage" && form.discountValue > 100) {
        setError("Diskon persentase tidak boleh lebih dari 100%.");
        return;
      }

      if (form.minPurchase < 0) {
        setError("Minimal pembelian tidak valid.");
        return;
      }
    }

    if (
      form.promotionType === "free_shipping" &&
      form.freeShippingCondition === "specific_menu" &&
      form.freeShippingMenuIds.length === 0
    ) {
      setError("Pilih minimal satu menu untuk promo gratis ongkir.");
      return;
    }

    if (
      form.promotionType === "free_shipping" &&
      form.freeShippingCondition === "minimum_purchase" &&
      form.freeShippingMinPurchase <= 0
    ) {
      setError("Masukkan minimal pembelian yang valid.");
      return;
    }

    const payload: PromotionInput = {
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
      discountValue: form.promotionType === "discount" ? form.discountValue : 0,
      minPurchase: form.promotionType === "discount" ? form.minPurchase : 0,
      freeShippingMenuIds:
        form.promotionType === "free_shipping" &&
        form.freeShippingCondition === "specific_menu"
          ? form.freeShippingMenuIds
          : [],
      freeShippingMinPurchase:
        form.promotionType === "free_shipping" &&
        form.freeShippingCondition === "minimum_purchase"
          ? form.freeShippingMinPurchase
          : 0,
    };

    setSaving(true);

    try {
      await onSave(payload);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Promosi gagal disimpan."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="kt-promo-modal-backdrop" onMouseDown={onClose}>
      <div
        className="kt-promo-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="kt-promo-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="kt-promo-modal-header">
          <div>
            <h2 id="kt-promo-modal-title">
              {promotion ? "Edit Promosi" : "Tambah Promosi"}
            </h2>
            <p>Atur diskon atau keuntungan gratis ongkir.</p>
          </div>
          <button
            type="button"
            className="kt-promo-modal-close"
            onClick={onClose}
            aria-label="Tutup"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="kt-promo-modal-body">
            <div className="kt-promo-form-field">
              <label>Nama Promosi</label>
              <input
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                placeholder="Contoh: Gratis Ongkir Spesial"
                maxLength={100}
                required
              />
            </div>

            <div className="kt-promo-form-field">
              <label>Deskripsi</label>
              <textarea
                value={form.description}
                onChange={(event) => update("description", event.target.value)}
                placeholder="Deskripsi singkat promosi"
                rows={2}
                maxLength={300}
              />
            </div>

            <section className="kt-promo-form-section">
              <h3>Jenis Promosi</h3>
              <div className="kt-promo-type-options">
                <label className={form.promotionType === "discount" ? "selected" : ""}>
                  <input
                    type="radio"
                    name="promotionType"
                    checked={form.promotionType === "discount"}
                    onChange={() => update("promotionType", "discount")}
                  />
                  <span>
                    <strong>Diskon Menu</strong>
                    <small>Potongan persentase atau nominal.</small>
                  </span>
                </label>

                <label className={form.promotionType === "free_shipping" ? "selected" : ""}>
                  <input
                    type="radio"
                    name="promotionType"
                    checked={form.promotionType === "free_shipping"}
                    onChange={() => update("promotionType", "free_shipping")}
                  />
                  <span>
                    <strong>Gratis Ongkir</strong>
                    <small>Bebaskan biaya pengantaran sesuai syarat.</small>
                  </span>
                </label>
              </div>
            </section>

            {form.promotionType === "discount" ? (
              <section className="kt-promo-form-section">
                <h3>Pengaturan Diskon</h3>

                <div className="kt-promo-form-grid">
                  <div className="kt-promo-form-field">
                    <label>Jenis Diskon</label>
                    <select
                      value={form.discountType}
                      onChange={(event) =>
                        update("discountType", event.target.value as "percentage" | "fixed")
                      }
                    >
                      <option value="percentage">Persentase (%)</option>
                      <option value="fixed">Nominal (Rp)</option>
                    </select>
                  </div>

                  <div className="kt-promo-form-field">
                    <label>
                      Nilai Diskon {form.discountType === "percentage" ? "(%)" : "(Rp)"}
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={form.discountType === "percentage" ? 100 : undefined}
                      value={form.discountValue}
                      onChange={(event) =>
                        update("discountValue", Number(event.target.value))
                      }
                    />
                  </div>
                </div>

                <div className="kt-promo-form-field">
                  <label>Minimal Pembelian (Rp)</label>
                  <input
                    inputMode="numeric"
                    value={formatRupiah(form.minPurchase)}
                    onChange={(event) =>
                      update("minPurchase", parseRupiah(event.target.value))
                    }
                  />
                </div>
              </section>
            ) : (
              <section className="kt-promo-form-section">
                <h3>Syarat Gratis Ongkir</h3>

                <div className="kt-promo-condition-options">
                  <label className={form.freeShippingCondition === "none" ? "selected" : ""}>
                    <input
                      type="radio"
                      name="freeShippingCondition"
                      checked={form.freeShippingCondition === "none"}
                      onChange={() => update("freeShippingCondition", "none")}
                    />
                    <span>
                      <strong>Tanpa Minimal Pembelian</strong>
                      <small>Semua pesanan delivery memenuhi syarat.</small>
                    </span>
                  </label>

                  <label className={form.freeShippingCondition === "specific_menu" ? "selected" : ""}>
                    <input
                      type="radio"
                      name="freeShippingCondition"
                      checked={form.freeShippingCondition === "specific_menu"}
                      onChange={() => update("freeShippingCondition", "specific_menu")}
                    />
                    <span>
                      <strong>Menu Tertentu</strong>
                      <small>Pelanggan harus membeli minimal satu menu pilihan.</small>
                    </span>
                  </label>

                  <label className={form.freeShippingCondition === "minimum_purchase" ? "selected" : ""}>
                    <input
                      type="radio"
                      name="freeShippingCondition"
                      checked={form.freeShippingCondition === "minimum_purchase"}
                      onChange={() => update("freeShippingCondition", "minimum_purchase")}
                    />
                    <span>
                      <strong>Minimal Pembelian</strong>
                      <small>Gratis ongkir setelah subtotal mencapai nominal tertentu.</small>
                    </span>
                  </label>
                </div>

                {form.freeShippingCondition === "specific_menu" && (
                  <div className="kt-promo-menu-picker">
                    <label>Pilih Menu yang Memenuhi Syarat</label>
                    {menuItems.length === 0 ? (
                      <p className="kt-promo-menu-empty">Belum ada menu yang tersedia.</p>
                    ) : (
                      <div className="kt-promo-menu-list">
                        {menuItems.map((item) => (
                          <label className="kt-promo-menu-option" key={item.id}>
                            <input
                              type="checkbox"
                              checked={form.freeShippingMenuIds.includes(item.id)}
                              onChange={() => toggleMenu(item.id)}
                            />
                            <span>{item.name}</span>
                            <small>{formatRupiah(item.price)}</small>
                          </label>
                        ))}
                      </div>
                    )}
                    <small className="kt-promo-field-hint">
                      Promo berlaku jika keranjang berisi minimal satu menu yang dipilih.
                    </small>
                  </div>
                )}

                {form.freeShippingCondition === "minimum_purchase" && (
                  <div className="kt-promo-form-field">
                    <label>Minimal Pembelian (Rp)</label>
                    <input
                      inputMode="numeric"
                      value={formatRupiah(form.freeShippingMinPurchase)}
                      onChange={(event) =>
                        update(
                          "freeShippingMinPurchase",
                          parseRupiah(event.target.value)
                        )
                      }
                      placeholder="Contoh: 50.000"
                    />
                  </div>
                )}
              </section>
            )}

            <section className="kt-promo-form-section">
              <h3>Periode Promosi</h3>
              <div className="kt-promo-form-grid">
                <div className="kt-promo-form-field">
                  <label>Tanggal Mulai</label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(event) => update("startDate", event.target.value)}
                    required
                  />
                </div>

                <div className="kt-promo-form-field">
                  <label>Tanggal Berakhir</label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(event) => update("endDate", event.target.value)}
                    min={form.startDate || undefined}
                    required
                  />
                </div>
              </div>
            </section>

            <label className="kt-promo-active-option">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => update("isActive", event.target.checked)}
              />
              <span>Aktifkan promosi</span>
            </label>

            {error && (
              <div className="kt-promo-form-error" role="alert">
                {error}
              </div>
            )}
          </div>

          <div className="kt-promo-modal-footer">
            <button
              type="button"
              className="kt-promo-button secondary"
              onClick={onClose}
              disabled={saving}
            >
              Batal
            </button>
            <button
              type="submit"
              className="kt-promo-button primary"
              disabled={saving}
            >
              {saving ? "Menyimpan..." : "Simpan Promosi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}