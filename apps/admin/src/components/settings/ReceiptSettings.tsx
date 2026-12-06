
import { useEffect, useState } from "react";

import {
  getReceiptSettings,
  saveReceiptSettings,
  DEFAULT_RECEIPT_SETTINGS,
  type ReceiptSettings,
} from "@kampong-tenga/firebase";

import type { Order } from "../../types";
import { db } from "../../lib/firebase";
import { useNotification } from "../feedback/NotificationProvider";
import ReceiptDocument from "../orders/ReceiptDocument";
import "./ReceiptSettings.css";
import "../orders/ReceiptDocument.css";

const visibilityOptions: {
  key: keyof ReceiptSettings["show"];
  label: string;
}[] = [
  { key: "storeName", label: "Restoran" },
  { key: "subtitle", label: "Subjudul" },
  { key: "address", label: "Alamat Restoran" },
  { key: "phone", label: "Telepon Restoran" },
  { key: "orderNumber", label: "Nomor transaksi" },
  { key: "dateTime", label: "Tanggal dan waktu" },
  { key: "customer", label: "Nama pelanggan" },
  { key: "customerPhone", label: "Nomor telepon pelanggan" },
  { key: "orderType", label: "Jenis pesanan" },
  { key: "deliveryAddress", label: "Alamat pengantaran" },
  { key: "paymentStatus", label: "Status pembayaran" },
  { key: "items", label: "Rincian produk" },
  { key: "subtotal", label: "Subtotal" },
  { key: "deliveryFee", label: "Biaya pengantaran" },
  { key: "total", label: "Total pembayaran" },
  { key: "notes", label: "Catatan pesanan" },
  { key: "footerMessage", label: "Pesan footer utama" },
  { key: "footerNote", label: "Pesan footer tambahan" },
];

const PREVIEW_ORDER: Order = {
  id: "KT-20261202-001",
  customer: "Pelanggan Contoh",
  phone: "0812-3456-7890",
  type: "Delivery",
  time: "10:30",
  date: "02 Des 2026",
  total: 63000,
  subtotal: 58000,
  deliveryFee: 5000,
  status: "Selesai",
  paymentStatus: "Lunas",
  address: "Alamat pelanggan",
  notes: "Contoh catatan pelanggan.",
  color: "",
  initials: "PC",
  items: [
    {
      name: "Nasi Goreng Spesial",
      quantity: 2,
      price: 25000,
    },
    {
      name: "Es Teh",
      quantity: 1,
      price: 8000,
    },
  ],
};

export default function ReceiptSettings() {
  const { notify } = useNotification();

  const [settings, setSettings] = useState<ReceiptSettings>(
    DEFAULT_RECEIPT_SETTINGS,
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await getReceiptSettings(db);

        if (active) setSettings(data);
      } catch (error) {
        console.error("Gagal memuat pengaturan struk:", error);

        if (active) {
          notify(
            "error",
            "Pengaturan struk gagal dimuat",
            "Periksa koneksi dan hak akses Owner.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [notify]);

  function updateField<K extends keyof ReceiptSettings>(
    key: K,
    value: ReceiptSettings[K],
  ) {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function updateLabel(
    key: keyof ReceiptSettings["labels"],
    value: string,
  ) {
    setSettings((current) => ({
      ...current,
      labels: {
        ...current.labels,
        [key]: value,
      },
    }));
  }

  function toggleVisibility(
    key: keyof ReceiptSettings["show"],
  ) {
    setSettings((current) => ({
      ...current,
      show: {
        ...current.show,
        [key]: !current.show[key],
      },
    }));
  }

  async function handleSave() {
    setSaving(true);

    try {
      await saveReceiptSettings(db, settings);

      notify(
        "success",
        "Pengaturan struk disimpan",
        "Konfigurasi baru akan digunakan untuk struk berikutnya dan cetak ulang.",
      );
    } catch (error) {
      console.error("Gagal menyimpan pengaturan struk:", error);

      notify(
        "error",
        "Pengaturan gagal disimpan",
        error instanceof Error
          ? error.message
          : "Periksa koneksi dan hak akses Owner.",
      );
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setSettings({ ...DEFAULT_RECEIPT_SETTINGS });
  }

  if (loading) {
    return (
      <section className="surface kt-receipt-settings">
        <div className="kt-receipt-loading">
          Memuat pengaturan struk...
        </div>
      </section>
    );
  }

  const paperWidth =
    settings.paperWidth === "58mm" ? "58mm" : "80mm";

  return (
    <section className="surface kt-receipt-settings">
      <div className="kt-settings-card-heading">
        <div>
          <h2>Pengaturan Struk</h2>
          <p>
            Atur informasi yang tampil pada struk transaksi dan
            lihat hasilnya secara langsung.
          </p>
        </div>

        <span className="kt-settings-owner-label">OWNER</span>
      </div>

      <div className="kt-receipt-layout">
        <div className="kt-receipt-editor">
          <section className="kt-receipt-editor-section">
            <h3>Ukuran dan identitas toko</h3>

            <label>
              Ukuran kertas
              <select
                value={settings.paperWidth}
                onChange={(event) =>
                  updateField(
                    "paperWidth",
                    event.target.value as ReceiptSettings["paperWidth"],
                  )
                }
              >
                <option value="58mm">Thermal 58 mm</option>
                <option value="80mm">Thermal 80 mm</option>
              </select>
            </label>

            <label>
              Nama Restoran
              <input
                value={settings.storeName}
                onChange={(event) =>
                  updateField("storeName", event.target.value)
                }
                placeholder="Nama restoran"
              />
            </label>

            <label>
              Judul struk
              <input
                value={settings.receiptTitle}
                onChange={(event) =>
                  updateField("receiptTitle", event.target.value)
                }
                placeholder="Bukti transaksi"
              />
            </label>

            <label>
              Subjudul
              <input
                value={settings.subtitle}
                onChange={(event) =>
                  updateField("subtitle", event.target.value)
                }
                placeholder="Slogan atau keterangan toko"
              />
            </label>

            <label>
              Alamat toko
              <textarea
                rows={2}
                value={settings.address}
                onChange={(event) =>
                  updateField("address", event.target.value)
                }
                placeholder="Alamat toko"
              />
            </label>

            <label>
              Nomor telepon toko
              <input
                value={settings.phone}
                onChange={(event) =>
                  updateField("phone", event.target.value)
                }
                placeholder="Nomor telepon"
              />
            </label>
          </section>

          <section className="kt-receipt-editor-section">
            <h3>Label informasi struk</h3>

            {(
              Object.keys(settings.labels) as
                (keyof ReceiptSettings["labels"])[]
            ).map((key) => (
              <label key={key}>
                {key === "orderNumber" ? "Nomor transaksi" :
                 key === "dateTime" ? "Tanggal dan waktu" :
                 key === "customer" ? "Nama pelanggan" :
                 key === "customerPhone" ? "Nomor telepon pelanggan" :
                 key === "orderType" ? "Jenis pesanan" :
                 key === "address" ? "Alamat pengantaran" :
                 key === "paymentStatus" ? "Status pembayaran" :
                 key === "items" ? "Judul rincian produk" :
                 key === "subtotal" ? "Label subtotal" :
                 key === "deliveryFee" ? "Label biaya pengantaran" :
                 key === "total" ? "Label total" :
                 "Label catatan"}
                <input
                  value={settings.labels[key]}
                  onChange={(event) =>
                    updateLabel(key, event.target.value)
                  }
                />
              </label>
            ))}
          </section>

          <section className="kt-receipt-editor-section">
            <h3>Footer struk</h3>

            <label>
              Pesan utama
              <input
                value={settings.footerMessage}
                onChange={(event) =>
                  updateField("footerMessage", event.target.value)
                }
                placeholder="Terima kasih!"
              />
            </label>

            <label>
              Pesan tambahan
              <textarea
                rows={2}
                value={settings.footerNote}
                onChange={(event) =>
                  updateField("footerNote", event.target.value)
                }
                placeholder="Simpan struk ini sebagai bukti transaksi."
              />
            </label>
          </section>

          <section className="kt-receipt-editor-section">
            <h3>Tampilkan atau sembunyikan informasi</h3>

            <div className="kt-receipt-visibility-list">
              {visibilityOptions.map((option) => (
                <label
                  className="kt-receipt-visibility-option"
                  key={option.key}
                >
                  <input
                    type="checkbox"
                    checked={settings.show[option.key]}
                    onChange={() =>
                      toggleVisibility(option.key)
                    }
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </section>

          <div className="kt-receipt-editor-actions">
            <button
              type="button"
              className="kt-settings-secondary-button"
              onClick={handleReset}
              disabled={saving}
            >
              Kembalikan Default
            </button>

            <button
              type="button"
              className="kt-settings-primary-button"
              onClick={() => void handleSave()}
              disabled={saving}
            >
              {saving ? "Menyimpan..." : "Simpan Pengaturan"}
            </button>
          </div>
        </div>

        <div className="kt-receipt-preview-column">
          <div className="kt-receipt-preview-heading">
            <div>
              <h3>Live Preview</h3>
              <p>Contoh tampilan struk transaksi</p>
            </div>
            <span>{paperWidth}</span>
          </div>

          <div className="kt-receipt-preview-stage">
            <ReceiptDocument
              order={PREVIEW_ORDER}
              settings={settings}
            />
          </div>

          <p className="kt-receipt-preview-hint">
            Preview ini menggunakan data transaksi contoh.
            PDF dan print menggunakan desain struk yang sama.
          </p>
        </div>
      </div>
    </section>
  );
}
