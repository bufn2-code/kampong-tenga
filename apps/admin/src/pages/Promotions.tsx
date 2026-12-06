import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
  getMenuItems,
  type Promotion,
  type PromotionInput,
  type MenuItem,
  initializeFirebase,
} from "@kampong-tenga/firebase";
import { useNotification } from "../components/feedback/NotificationProvider";
import PromotionTable from "../components/promotions/PromotionTable";
import PromotionFormModal from "../components/promotions/PromotionFormModal";
import type { Firestore } from "firebase/firestore";
import "../components/promotions/Promotion.css";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let cachedDb: Firestore | null = null;

function getDatabase(): Firestore {
  if (!cachedDb) {
    cachedDb = initializeFirebase(firebaseConfig).db;
  }

  return cachedDb;
}

type StatusFilter = "all" | "active" | "inactive" | "scheduled" | "expired";

function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getStatus(promotion: Promotion) {
  const today = getTodayString();

  if (!promotion.isActive) return "inactive";
  if (promotion.startDate > today) return "scheduled";
  if (promotion.endDate < today) return "expired";

  return "active";
}

export default function Promotions() {
  const { notify, confirm } = useNotification();

  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<Promotion | null>(null);

  const loadPromotions = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const db = getDatabase();
      const [promotionData, menuData] = await Promise.all([
        getPromotions(db),
        getMenuItems(db),
      ]);

      promotionData.sort((a, b) => b.startDate.localeCompare(a.startDate));
      setPromotions(promotionData);
      setMenuItems(menuData);
    } catch (error) {
      console.error("Gagal memuat data promosi:", error);
      setLoadError("Data promosi atau menu gagal dimuat. Periksa koneksi dan akses database.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPromotions();
  }, [loadPromotions]);

  const filteredPromotions = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return promotions.filter((promotion) => {
      const matchesSearch =
        !keyword ||
        promotion.name.toLowerCase().includes(keyword) ||
        promotion.description.toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "all" || getStatus(promotion) === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [promotions, search, statusFilter]);

  const activeCount = promotions.filter(
    (promotion) => getStatus(promotion) === "active"
  ).length;

  const scheduledCount = promotions.filter(
    (promotion) => getStatus(promotion) === "scheduled"
  ).length;

  const expiredCount = promotions.filter(
    (promotion) => getStatus(promotion) === "expired"
  ).length;

  function openCreateModal() {
    setEditingPromotion(null);
    setModalOpen(true);
  }

  function openEditModal(promotion: Promotion) {
    setEditingPromotion(promotion);
    setModalOpen(true);
  }

  async function handleSave(data: PromotionInput) {
    if (editingPromotion) {
      await updatePromotion(getDatabase(), editingPromotion.id, data);
      notify("success", "Promosi diperbarui", "Perubahan promosi berhasil disimpan.");
    } else {
      await createPromotion(getDatabase(), data);
      notify("success", "Promosi ditambahkan", "Promosi baru berhasil dibuat.");
    }

    setModalOpen(false);
    setEditingPromotion(null);
    await loadPromotions();
  }

  async function handleToggle(promotion: Promotion) {
    const nextActive = !promotion.isActive;

    const confirmed = await confirm({
      title: nextActive ? "Aktifkan promosi?" : "Nonaktifkan promosi?",
      message: nextActive
        ? `Promosi "${promotion.name}" akan diaktifkan.`
        : `Promosi "${promotion.name}" tidak akan ditampilkan sebagai promosi aktif.`,
      confirmLabel: nextActive ? "Aktifkan" : "Nonaktifkan",
      cancelLabel: "Batal",
      variant: "primary",
    });

    if (!confirmed) return;

    try {
      await updatePromotion(getDatabase(), promotion.id, { isActive: nextActive });
      notify(
        "success",
        nextActive ? "Promosi diaktifkan" : "Promosi dinonaktifkan",
        `Status "${promotion.name}" berhasil diperbarui.`
      );
      await loadPromotions();
    } catch (error) {
      console.error("Gagal mengubah status promosi:", error);
      notify("error", "Gagal memperbarui promosi", "Silakan coba kembali.");
    }
  }

  async function handleDelete(promotion: Promotion) {
    const confirmed = await confirm({
      title: "Hapus promosi?",
      message: `Promosi "${promotion.name}" akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.`,
      confirmLabel: "Hapus Promosi",
      cancelLabel: "Batal",
      variant: "danger",
    });

    if (!confirmed) return;

    try {
      await deletePromotion(getDatabase(), promotion.id);
      notify("success", "Promosi dihapus", `"${promotion.name}" berhasil dihapus.`);
      await loadPromotions();
    } catch (error) {
      console.error("Gagal menghapus promosi:", error);
      notify("error", "Gagal menghapus promosi", "Silakan coba kembali.");
    }
  }

  return (
    <div className="kt-promo-page">
      <div className="kt-promo-page-header">
        <div>
          <h1>Promosi</h1>
          <p>Kelola diskon dan program promosi Kampong Tenga.</p>
        </div>
        <button
          type="button"
          className="kt-promo-button primary"
          onClick={openCreateModal}
        >
          <span>+</span>
          Tambah Promosi
        </button>
      </div>

      <div className="kt-promo-stats">
        <div className="kt-promo-stat-card">
          <div className="kt-promo-stat-icon total">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" />
              <circle cx="7.5" cy="7.5" r="1.3" />
            </svg>
          </div>
          <div className="kt-promo-stat-copy">
            <span>Total Promosi</span>
            <strong>{promotions.length}</strong>
          </div>
        </div>

        <div className="kt-promo-stat-card">
          <div className="kt-promo-stat-icon active">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="m8 12 2.5 2.5L16 9" />
            </svg>
          </div>
          <div className="kt-promo-stat-copy">
            <span>Promosi Berjalan</span>
            <strong>{activeCount}</strong>
          </div>
        </div>

        <div className="kt-promo-stat-card">
          <div className="kt-promo-stat-icon scheduled">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M16 3v4M8 3v4M3 10h18M8 14h3M8 17h6" />
            </svg>
          </div>
          <div className="kt-promo-stat-copy">
            <span>Terjadwal</span>
            <strong>{scheduledCount}</strong>
          </div>
        </div>
      </div>

      <div className="kt-promo-toolbar">
        <div className="kt-promo-search">
          <span className="kt-promo-search-icon">⌕</span>
          <input
            type="search"
            placeholder="Cari nama promosi..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          className="kt-promo-filter"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
          aria-label="Filter status promosi"
        >
          <option value="all">Semua Status</option>
          <option value="active">Berjalan</option>
          <option value="scheduled">Terjadwal</option>
          <option value="expired">Berakhir</option>
          <option value="inactive">Nonaktif</option>
        </select>
      </div>

      {loading ? (
        <div className="kt-promo-message">Memuat data promosi...</div>
      ) : loadError ? (
        <div className="kt-promo-message error">
          <p>{loadError}</p>
          <button
            type="button"
            className="kt-promo-button secondary"
            onClick={() => void loadPromotions()}
          >
            Coba Lagi
          </button>
        </div>
      ) : (
        <div className="kt-promo-table-container">
          <PromotionTable
            promotions={filteredPromotions}
            onEdit={openEditModal}
            onToggle={handleToggle}
            onDelete={handleDelete}
          />
        </div>
      )}

      {expiredCount > 0 && (
        <p className="kt-promo-expired-note">
          {expiredCount} promosi telah melewati tanggal berakhir.
        </p>
      )}

      {modalOpen && (
        <PromotionFormModal
          promotion={editingPromotion}
          menuItems={menuItems}
          onClose={() => {
            setModalOpen(false);
            setEditingPromotion(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}