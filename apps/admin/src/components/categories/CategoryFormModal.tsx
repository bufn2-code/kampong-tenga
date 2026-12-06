import { useState, type FormEvent } from "react";
import type {
  MenuCategory,
  MenuCategoryInput,
} from "@kampong-tenga/firebase";

type Props = {
  category: MenuCategory | null;
  onClose: () => void;
  onSave: (data: MenuCategoryInput) => Promise<void>;
};

export default function CategoryFormModal({
  category,
  onClose,
  onSave,
}: Props) {
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(
    category?.description ?? ""
  );
  const [isActive, setIsActive] = useState(
    category?.isActive ?? true
  );
  const [sortOrder, setSortOrder] = useState(
    String(category?.sortOrder ?? 0)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Nama kategori wajib diisi.");
      return;
    }

    const parsedSortOrder = Number(sortOrder);

    if (
      !Number.isInteger(parsedSortOrder) ||
      parsedSortOrder < 0
    ) {
      setError("Urutan harus berupa angka bulat 0 atau lebih.");
      return;
    }

    setSaving(true);

    try {
      await onSave({
        name: trimmedName,
        description: description.trim(),
        isActive,
        sortOrder: parsedSortOrder,
      });
    } catch (err) {
      console.error("Gagal menyimpan kategori:", err);
      setError("Kategori gagal disimpan. Periksa koneksi dan akses Firestore.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="kt-category-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <section
        className="kt-category-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="kt-category-modal-title"
      >
        <header className="kt-category-modal-header">
          <div>
            <span className="eyebrow">KAMPONG TENGA</span>
            <h2 id="kt-category-modal-title">
              {category ? "Edit Kategori" : "Tambah Kategori"}
            </h2>
            <p>
              {category
                ? "Perbarui informasi kategori menu."
                : "Buat kategori baru untuk mengelompokkan menu."}
            </p>
          </div>

          <button
            type="button"
            className="kt-category-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup"
          >
            ×
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="kt-category-modal-body">
            <div className="kt-category-field">
              <label htmlFor="kt-category-name">
                Nama Kategori *
              </label>
              <input
                id="kt-category-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Contoh: Makanan Utama"
                maxLength={60}
                required
                autoFocus
              />
            </div>

            <div className="kt-category-field">
              <label htmlFor="kt-category-description">
                Deskripsi
              </label>
              <textarea
                id="kt-category-description"
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                placeholder="Jelaskan kategori ini..."
                rows={3}
                maxLength={250}
              />
            </div>

            <div className="kt-category-form-grid">
              <div className="kt-category-field">
                <label htmlFor="kt-category-order">
                  Urutan Tampilan
                </label>
                <input
                  id="kt-category-order"
                  type="number"
                  min="0"
                  step="1"
                  value={sortOrder}
                  onChange={(event) =>
                    setSortOrder(event.target.value)
                  }
                />
              </div>

              <div className="kt-category-field">
                <label>Status Kategori</label>
                <label className="kt-category-active-option">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(event) =>
                      setIsActive(event.target.checked)
                    }
                  />
                  <span>
                    <strong>Aktif</strong>
                    <small>Kategori dapat digunakan</small>
                  </span>
                </label>
              </div>
            </div>

            {error && (
              <div className="kt-category-form-error">
                {error}
              </div>
            )}
          </div>

          <footer className="kt-category-modal-footer">
            <button
              type="button"
              className="kt-category-secondary"
              onClick={onClose}
              disabled={saving}
            >
              Batal
            </button>

            <button
              type="submit"
              className="kt-category-primary"
              disabled={saving}
            >
              {saving
                ? "Menyimpan..."
                : category
                  ? "Simpan Perubahan"
                  : "Simpan Kategori"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
