
import "../components/categories/Category.css";
import { useEffect, useMemo, useState } from "react";

import {
  createMenuCategory,
  deleteMenuCategory,
  getMenuCategories,
  getMenuItems,
  updateMenuCategory,
  type MenuCategory,
  type MenuCategoryInput,
  type MenuItem,
} from "@kampong-tenga/firebase";

import { db } from "../lib/firebase";
import Icon from "../components/common/Icon";
import CategoryTable from "../components/categories/CategoryTable";
import CategoryFormModal from "../components/categories/CategoryFormModal";
import { useNotification } from "../components/feedback/NotificationProvider";

export default function Categories() {
  const { notify, confirm } = useNotification();

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<MenuCategory | null>(null);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [categoryData, itemData] = await Promise.all([
        getMenuCategories(db),
        getMenuItems(db),
      ]);

      setCategories(
        categoryData.sort(
          (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
        )
      );
      setItems(itemData);
    } catch (err) {
      console.error("Gagal mengambil kategori:", err);
      setError(
        "Data kategori gagal dimuat. Periksa koneksi dan akses Firestore."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function initialLoad() {
      setLoading(true);
      setError("");

      try {
        const [categoryData, itemData] = await Promise.all([
          getMenuCategories(db),
          getMenuItems(db),
        ]);

        if (!active) return;

        setCategories(
          categoryData.sort(
            (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
          )
        );
        setItems(itemData);
      } catch (err) {
        console.error("Gagal mengambil kategori:", err);

        if (active) {
          setError(
            "Data kategori gagal dimuat. Periksa koneksi dan akses Firestore."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    initialLoad();

    return () => {
      active = false;
    };
  }, []);

  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return categories.filter((category) => {
      return (
        !query ||
        category.name?.toLowerCase().includes(query) ||
        category.description?.toLowerCase().includes(query)
      );
    });
  }, [categories, searchQuery]);

  const usageCounts = useMemo(() => {
    const counts: Record<string, number> = {};

    for (const item of items) {
      counts[item.categoryId] =
        (counts[item.categoryId] || 0) + 1;
    }

    return counts;
  }, [items]);

  const activeCount = categories.filter(
    (category) => category.isActive
  ).length;

  function openCreateForm() {
    setEditingCategory(null);
    setFormOpen(true);
  }

  function openEditForm(category: MenuCategory) {
    setEditingCategory(category);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingCategory(null);
  }

  async function handleSaveCategory(data: MenuCategoryInput) {
    const duplicate = categories.some(
      (category) =>
        category.id !== editingCategory?.id &&
        category.name.trim().toLowerCase() ===
          data.name.trim().toLowerCase()
    );

    if (duplicate) {
      throw new Error("Nama kategori sudah digunakan.");
    }

    if (editingCategory) {
      await updateMenuCategory(db, editingCategory.id, data);

      setCategories((current) =>
        current
          .map((category) =>
            category.id === editingCategory.id
              ? { ...category, ...data }
              : category
          )
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );

      notify(
        "success",
        "Kategori berhasil diperbarui",
        `Perubahan kategori "${data.name}" berhasil disimpan.`
      );
    } else {
      const newId = await createMenuCategory(db, data);

      setCategories((current) =>
        [...current, { id: newId, ...data }].sort(
          (a, b) => a.sortOrder - b.sortOrder
        )
      );

      notify(
        "success",
        "Kategori berhasil ditambahkan",
        `Kategori "${data.name}" berhasil disimpan.`
      );
    }

    closeForm();
  }

  async function handleToggleCategory(category: MenuCategory) {
    const nextStatus = !category.isActive;

    const confirmed = await confirm({
      title: nextStatus
        ? "Aktifkan kategori?"
        : "Nonaktifkan kategori?",
      message: nextStatus
        ? `Kategori "${category.name}" akan diaktifkan dan dapat digunakan.`
        : `Kategori "${category.name}" akan dinonaktifkan.`,
      confirmLabel: nextStatus ? "Aktifkan" : "Nonaktifkan",
      cancelLabel: "Batal",
      variant: "primary",
    });

    if (!confirmed) return;

    try {
      await updateMenuCategory(db, category.id, {
        isActive: nextStatus,
      });

      setCategories((current) =>
        current.map((item) =>
          item.id === category.id
            ? { ...item, isActive: nextStatus }
            : item
        )
      );

      notify(
        "success",
        nextStatus
          ? "Kategori berhasil diaktifkan"
          : "Kategori berhasil dinonaktifkan",
        `Status kategori "${category.name}" telah diperbarui.`
      );
    } catch (err) {
      console.error("Gagal mengubah status kategori:", err);

      notify(
        "error",
        "Status kategori gagal diperbarui",
        "Periksa koneksi internet dan akses Firestore, lalu coba lagi."
      );
    }
  }

  async function handleDeleteCategory(category: MenuCategory) {
    const usedCount = usageCounts[category.id] || 0;

    if (usedCount > 0) {
      notify(
        "warning",
        "Kategori belum dapat dihapus",
        `Kategori "${category.name}" masih digunakan oleh ${usedCount} menu. Pindahkan menu tersebut ke kategori lain terlebih dahulu.`
      );
      return;
    }

    const confirmed = await confirm({
      title: "Hapus kategori?",
      message: `Kategori "${category.name}" akan dihapus. Tindakan ini tidak dapat dibatalkan.`,
      confirmLabel: "Hapus Kategori",
      cancelLabel: "Batal",
      variant: "danger",
    });

    if (!confirmed) return;

    try {
      await deleteMenuCategory(db, category.id);

      setCategories((current) =>
        current.filter((item) => item.id !== category.id)
      );

      notify(
        "success",
        "Kategori berhasil dihapus",
        `Kategori "${category.name}" telah dihapus.`
      );
    } catch (err) {
      console.error("Gagal menghapus kategori:", err);

      notify(
        "error",
        "Kategori gagal dihapus",
        "Periksa koneksi internet dan akses Firestore, lalu coba lagi."
      );
    }
  }

  return (
    <div className="page-content kt-category-page">
      <section className="page-heading">
        <div>
          <div className="eyebrow">KAMPONG TENGA</div>
          <h1>Manajemen Kategori</h1>
          <p>
            Kelola pengelompokan menu agar katalog lebih teratur.
          </p>
        </div>

        <button
          type="button"
          className="kt-category-add-button"
          onClick={openCreateForm}
          disabled={loading || Boolean(error)}
        >
          <span>+</span>
          Tambah Kategori
        </button>
      </section>

      <section className="kt-category-overview">
        <div className="kt-category-overview-card">
          <span>Total Kategori</span>
          <strong>{loading ? "—" : categories.length}</strong>
          <small>Seluruh kategori tersimpan</small>
        </div>

        <div className="kt-category-overview-card">
          <span>Kategori Aktif</span>
          <strong>{loading ? "—" : activeCount}</strong>
          <small>Dapat digunakan</small>
        </div>

        <div className="kt-category-overview-card">
          <span>Total Menu</span>
          <strong>{loading ? "—" : items.length}</strong>
          <small>Menu dalam katalog</small>
        </div>
      </section>

      <section className="surface kt-category-list-surface">
        <div className="kt-category-list-heading">
          <div>
            <h2>Daftar Kategori</h2>
            <p>Data kategori yang tersimpan di database.</p>
          </div>
        </div>

        <div className="kt-category-toolbar">
          <label className="kt-category-search">
            <Icon name="search" size={18} />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Cari nama atau deskripsi kategori..."
            />
          </label>
        </div>

        {loading ? (
          <div className="kt-category-feedback">
            <div className="menu-loading-spinner" />
            <span>Memuat data kategori...</span>
          </div>
        ) : error ? (
          <div className="kt-category-feedback kt-category-error">
            <strong>Gagal memuat kategori</strong>
            <span>{error}</span>
            <button
              type="button"
              className="kt-category-primary"
              onClick={loadData}
            >
              Coba Lagi
            </button>
          </div>
        ) : (
          <>
            <CategoryTable
              categories={filteredCategories}
              usageCounts={usageCounts}
              onEdit={openEditForm}
              onToggle={handleToggleCategory}
              onDelete={handleDeleteCategory}
            />

            <div className="kt-category-table-footer">
              Menampilkan {filteredCategories.length} dari{" "}
              {categories.length} kategori
            </div>
          </>
        )}
      </section>

      {formOpen && (
        <CategoryFormModal
          category={editingCategory}
          onClose={closeForm}
          onSave={handleSaveCategory}
        />
      )}
    </div>
  );
}
