
import "../components/menu/Menu.css";
import { useEffect, useMemo, useState } from "react";

import {
  createMenuItem,
  deleteMenuItem,
  getMenuCategories,
  getMenuItems,
  updateMenuItem,
  type MenuCategory,
  type MenuItem,
  type MenuItemInput,
} from "@kampong-tenga/firebase";

import { db } from "../lib/firebase";
import Icon from "../components/common/Icon";
import MenuTable from "../components/menu/MenuTable";
import MenuFormModal from "../components/menu/MenuFormModal";
import { useNotification } from "../components/feedback/NotificationProvider";

export default function Menu() {
  const { notify, confirm } = useNotification();

  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  useEffect(() => {
    let active = true;

    async function loadMenuData() {
      setLoading(true);
      setError("");

      try {
        const [menuItems, menuCategories] = await Promise.all([
          getMenuItems(db),
          getMenuCategories(db),
        ]);

        if (!active) return;

        setItems(menuItems);
        setCategories(menuCategories);
      } catch (err) {
        console.error("Gagal mengambil data menu:", err);

        if (active) {
          setError(
            "Data menu gagal dimuat. Periksa koneksi dan akses Firestore."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadMenuData();

    return () => {
      active = false;
    };
  }, []);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return items.filter((item) => {
      const matchesSearch =
        !query ||
        item.name?.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query);

      const matchesCategory =
        categoryFilter === "Semua" ||
        item.categoryId === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [items, searchQuery, categoryFilter]);

  const availableCount = items.filter(
    (item) => item.isAvailable
  ).length;

  function openCreateForm() {
    setEditingItem(null);
    setFormOpen(true);
  }

  function openEditForm(item: MenuItem) {
    setEditingItem(item);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingItem(null);
  }

  async function handleSaveMenu(data: MenuItemInput) {
    if (editingItem) {
      await updateMenuItem(db, editingItem.id, data);

      setItems((current) =>
        current.map((item) =>
          item.id === editingItem.id
            ? { ...item, ...data }
            : item
        )
      );

      notify(
        "success",
        "Menu berhasil diperbarui",
        `Perubahan menu "${data.name}" berhasil disimpan.`
      );
    } else {
      const newId = await createMenuItem(db, data);

      setItems((current) => [
        ...current,
        {
          id: newId,
          ...data,
        },
      ]);

      notify(
        "success",
        "Menu berhasil ditambahkan",
        `Menu "${data.name}" berhasil disimpan.`
      );
    }

    closeForm();
  }

  async function handleDeleteMenu(item: MenuItem) {
    const confirmed = await confirm({
      title: "Hapus menu?",
      message: `Menu "${item.name}" akan dihapus dari daftar menu. Tindakan ini tidak dapat dibatalkan.`,
      confirmLabel: "Hapus Menu",
      cancelLabel: "Batal",
      variant: "danger",
    });

    if (!confirmed) return;

    try {
      await deleteMenuItem(db, item.id);

      setItems((current) =>
        current.filter((currentItem) => currentItem.id !== item.id)
      );

      notify(
        "success",
        "Menu berhasil dihapus",
        `Menu "${item.name}" telah dihapus dari daftar.`
      );
    } catch (err) {
      console.error("Gagal menghapus menu:", err);

      notify(
        "error",
        "Menu gagal dihapus",
        "Periksa koneksi internet dan akses Firestore, lalu coba lagi."
      );
    }
  }

  return (
    <div className="page-content menu-page">
      <section className="page-heading">
        <div>
          <div className="eyebrow">KAMPONG TENGA</div>
          <h1>Manajemen Menu</h1>
          <p>Kelola daftar makanan, minuman, harga, dan ketersediaan.</p>
        </div>

        <button
          type="button"
          className="kt-menu-add-button"
          onClick={openCreateForm}
          disabled={loading || categories.length === 0}
          title={
            categories.length === 0
              ? "Tambahkan kategori terlebih dahulu"
              : "Tambah menu baru"
          }
        >
          <span>+</span>
          Tambah Menu
        </button>
      </section>

      {categories.length === 0 && !loading && !error && (
        <div className="kt-menu-notice">
          Belum ada kategori menu. Tambahkan kategori terlebih dahulu
          sebelum membuat menu.
        </div>
      )}

      <section className="menu-overview">
        <div className="menu-overview-card">
          <span>Total Menu</span>
          <strong>{loading ? "—" : items.length}</strong>
          <small>Menu tersimpan</small>
        </div>

        <div className="menu-overview-card">
          <span>Menu Tersedia</span>
          <strong>{loading ? "—" : availableCount}</strong>
          <small>Dapat dipesan pelanggan</small>
        </div>

        <div className="menu-overview-card">
          <span>Kategori</span>
          <strong>{loading ? "—" : categories.length}</strong>
          <small>Kategori menu tersimpan</small>
        </div>
      </section>

      <section className="surface menu-list-surface">
        <div className="menu-list-heading">
          <div>
            <h2>Daftar Menu</h2>
            <p>Data menu yang tersimpan di database.</p>
          </div>
        </div>

        <div className="menu-toolbar">
          <label className="menu-search">
            <Icon name="search" size={18} />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Cari nama atau deskripsi menu..."
            />
          </label>

          <select
            className="menu-category-filter"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="Semua">Semua kategori</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="menu-feedback">
            <div className="menu-loading-spinner" />
            <span>Memuat data menu...</span>
          </div>
        ) : error ? (
          <div className="menu-feedback menu-error">
            <strong>Gagal memuat menu</strong>
            <span>{error}</span>
          </div>
        ) : (
          <>
            <MenuTable
              items={filteredItems}
              categories={categories}
              onEdit={openEditForm}
              onDelete={handleDeleteMenu}
            />

            <div className="menu-table-footer">
              Menampilkan {filteredItems.length} dari {items.length} menu
            </div>
          </>
        )}
      </section>

      {formOpen && (
        <MenuFormModal
          categories={categories}
          item={editingItem}
          onClose={closeForm}
          onSave={handleSaveMenu}
        />
      )}
    </div>
  );
}
