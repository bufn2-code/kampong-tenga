
import type { MenuCategory, MenuItem } from "@kampong-tenga/firebase";

type Props = {
  items: MenuItem[];
  categories: MenuCategory[];
  onEdit: (item: MenuItem) => void;
  onDelete: (item: MenuItem) => void;
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function MenuTable({
  items,
  categories,
  onEdit,
  onDelete,
}: Props) {
  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name])
  );

  if (items.length === 0) {
    return (
      <div className="menu-empty">
        <div className="menu-empty-icon">M</div>
        <strong>Belum ada menu</strong>
        <p>Tambahkan menu pertama untuk mulai mengelola katalog.</p>
      </div>
    );
  }

  return (
    <div className="menu-table-scroll">
      <table className="menu-table">
        <thead>
          <tr>
            <th>MENU</th>
            <th>KATEGORI</th>
            <th>HARGA</th>
            <th>KETERSEDIAAN</th>
            <th className="kt-menu-action-heading">AKSI</th>
          </tr>
        </thead>

        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <div className="menu-product">
                  {item.imageUrl ? (
                    <img
                      className="menu-product-image"
                      src={item.imageUrl}
                      alt={item.name}
                    />
                  ) : (
                    <div className="menu-product-placeholder">
                      {item.name?.charAt(0)?.toUpperCase() || "M"}
                    </div>
                  )}

                  <div className="menu-product-copy">
                    <strong>{item.name || "Tanpa nama"}</strong>
                    <span>{item.description || "Tidak ada deskripsi"}</span>
                  </div>
                </div>
              </td>

              <td>
                <span className="menu-category-label">
                  {categoryNames.get(item.categoryId) || "Tanpa kategori"}
                </span>
              </td>

              <td className="menu-price">
                {formatRupiah(Number(item.price) || 0)}
              </td>

              <td>
                <span
                  className={`menu-availability ${
                    item.isAvailable ? "available" : "unavailable"
                  }`}
                >
                  <span className="menu-status-dot" />
                  {item.isAvailable ? "Tersedia" : "Tidak tersedia"}
                </span>
              </td>

              <td>
                <div className="kt-menu-row-actions">
                  <button
                    type="button"
                    className="kt-menu-edit-button"
                    onClick={() => onEdit(item)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="kt-menu-delete-button"
                    onClick={() => onDelete(item)}
                  >
                    Hapus
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
