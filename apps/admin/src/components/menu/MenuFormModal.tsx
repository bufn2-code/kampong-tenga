
import { useEffect, useState, type FormEvent } from "react";

import type {
  MenuCategory,
  MenuItem,
  MenuItemInput,
} from "@kampong-tenga/firebase";

type Props = {
  categories: MenuCategory[];
  item: MenuItem | null;
  onClose: () => void;
  onSave: (data: MenuItemInput) => Promise<void>;
};

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

function formatPrice(value: string) {
  const digits = value.replace(/\D/g, "");

  if (!digits) return "";

  return Number(digits).toLocaleString("id-ID");
}

export default function MenuFormModal({
  categories,
  item,
  onClose,
  onSave,
}: Props) {
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(
    item?.description ?? ""
  );
  const [price, setPrice] = useState(
    item ? formatPrice(String(item.price)) : ""
  );
  const [categoryId, setCategoryId] = useState(
    item?.categoryId ?? categories[0]?.id ?? ""
  );
  const [isAvailable, setIsAvailable] = useState(
    item?.isAvailable ?? true
  );
  const [imageUrl] = useState(item?.imageUrl ?? "");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState(item?.imageUrl ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!imageFile) return;

    const objectUrl = URL.createObjectURL(imageFile);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  function handleImageChange(file: File | null) {
    setError("");

    if (!file) {
      setImageFile(null);
      setPreviewUrl(imageUrl);
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Format foto harus JPG, PNG, atau WEBP.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran foto maksimal 5 MB.");
      return;
    }

    setImageFile(file);
  }

  async function uploadImage(file: File): Promise<string> {
    if (!CLOUD_NAME || !UPLOAD_PRESET) {
      throw new Error(
        "Konfigurasi Cloudinary belum tersedia. Periksa file .env.local."
      );
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", UPLOAD_PRESET);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result?.error?.message || "Gagal mengunggah foto ke Cloudinary."
      );
    }

    if (!result.secure_url) {
      throw new Error("Cloudinary tidak mengembalikan URL foto.");
    }

    return result.secure_url as string;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const numericPrice = Number(price.replace(/\./g, ""));

    if (!name.trim()) {
      setError("Nama menu wajib diisi.");
      return;
    }

    if (!Number.isSafeInteger(numericPrice) || numericPrice <= 0) {
      setError("Harga harus berupa angka bulat lebih besar dari nol.");
      return;
    }

    if (!categoryId) {
      setError("Pilih kategori menu terlebih dahulu.");
      return;
    }

    setSaving(true);

    try {
      let finalImageUrl = imageUrl;

      if (imageFile) {
        finalImageUrl = await uploadImage(imageFile);
      }

      await onSave({
        name: name.trim(),
        description: description.trim(),
        price: numericPrice,
        categoryId,
        imageUrl: finalImageUrl,
        isAvailable,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan menu."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="kt-menu-modal-backdrop" onMouseDown={onClose}>
      <section
        className="kt-menu-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="kt-menu-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="kt-menu-modal-header">
          <div>
            <span className="eyebrow">KAMPONG TENGA</span>
            <h2 id="kt-menu-modal-title">
              {item ? "Edit Menu" : "Tambah Menu Baru"}
            </h2>
            <p>
              Lengkapi informasi menu yang akan ditampilkan kepada pelanggan.
            </p>
          </div>

          <button
            type="button"
            className="kt-menu-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup"
          >
            ×
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="kt-menu-modal-body">
            <div className="kt-menu-field">
              <label htmlFor="menu-name">Nama Menu *</label>
              <input
                id="menu-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Contoh: Nasi Goreng Kampong"
                required
              />
            </div>

            <div className="kt-menu-field">
              <label htmlFor="menu-description">Deskripsi</label>
              <textarea
                id="menu-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Jelaskan menu secara singkat..."
                rows={3}
              />
            </div>

            <div className="kt-menu-form-grid">
              <div className="kt-menu-field">
                <label htmlFor="menu-price">Harga (Rupiah) *</label>
                <input
                  id="menu-price"
                  type="text"
                  inputMode="numeric"
                  value={price}
                  onChange={(event) =>
                    setPrice(formatPrice(event.target.value))
                  }
                  placeholder="Contoh: 25.000"
                  required
                />
              </div>

              <div className="kt-menu-field">
                <label htmlFor="menu-category">Kategori *</label>
                <select
                  id="menu-category"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  required
                >
                  <option value="">Pilih kategori</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="kt-menu-field">
              <label>Foto Menu</label>

              <div className="kt-menu-image-picker">
                {previewUrl ? (
                  <img src={previewUrl} alt="Preview foto menu" />
                ) : (
                  <div className="kt-menu-image-placeholder">
                    <span>+</span>
                    <strong>Pilih foto menu</strong>
                    <small>JPG, PNG, atau WEBP · Maksimal 5 MB</small>
                  </div>
                )}

                <label className="kt-menu-upload-button">
                  {imageFile ? "Ganti Foto" : "Pilih Foto"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) =>
                      handleImageChange(event.target.files?.[0] ?? null)
                    }
                    disabled={saving}
                  />
                </label>
              </div>

              <small className="kt-menu-help">
                Foto akan diunggah ke Cloudinary saat menu disimpan.
              </small>
            </div>

            <label className="kt-menu-availability">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(event) => setIsAvailable(event.target.checked)}
              />
              <span>
                <strong>Menu tersedia</strong>
                <small>Menu dapat dipesan oleh pelanggan.</small>
              </span>
            </label>

            {error && (
              <div className="kt-menu-form-error" role="alert">
                {error}
              </div>
            )}
          </div>

          <footer className="kt-menu-modal-footer">
            <button
              type="button"
              className="kt-menu-secondary-button"
              onClick={onClose}
              disabled={saving}
            >
              Batal
            </button>

            <button
              type="submit"
              className="kt-menu-primary-button"
              disabled={saving || categories.length === 0}
            >
              {saving
                ? "Mengunggah dan menyimpan..."
                : item
                  ? "Simpan Perubahan"
                  : "Simpan Menu"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
