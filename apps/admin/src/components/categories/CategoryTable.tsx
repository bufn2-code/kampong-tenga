import type { MenuCategory } from "@kampong-tenga/firebase";

type Props = {
  categories: MenuCategory[];
  usageCounts: Record<string, number>;
  onEdit: (category: MenuCategory) => void;
  onToggle: (category: MenuCategory) => void;
  onDelete: (category: MenuCategory) => void;
};

export default function CategoryTable({
  categories,
  usageCounts,
  onEdit,
  onToggle,
  onDelete,
}: Props) {
  if (categories.length === 0) {
    return (
      <div className="kt-category-empty">
        <div className="kt-category-empty-icon">K</div>
        <strong>Belum ada kategori</strong>
        <p>Tambahkan kategori pertama untuk mengelompokkan menu.</p>
      </div>
    );
  }

  return (
    <div className="kt-category-table-scroll">
      <table className="kt-category-table">
        <thead>
          <tr>
            <th>KATEGORI</th>
            <th>DESKRIPSI</th>
            <th>JUMLAH MENU</th>
            <th>STATUS</th>
            <th className="kt-category-action-heading">AKSI</th>
          </tr>
        </thead>

        <tbody>
          {categories.map((category) => (
            <tr key={category.id}>
              <td>
                <div className="kt-category-name">
                  <div className="kt-category-avatar">
                    {category.name?.charAt(0)?.toUpperCase() || "K"}
                  </div>
                  <strong>{category.name}</strong>
                </div>
              </td>

              <td>
                <span className="kt-category-description">
                  {category.description || "Tidak ada deskripsi"}
                </span>
              </td>

              <td>
                <span className="kt-category-count">
                  {usageCounts[category.id] || 0} menu
                </span>
              </td>

              <td>
                <span
                  className={`kt-category-status ${
                    category.isActive ? "active" : "inactive"
                  }`}
                >
                  <span />
                  {category.isActive ? "Aktif" : "Nonaktif"}
                </span>
              </td>

              <td>
                <div className="kt-category-actions">
                  <button
                    type="button"
                    className="kt-category-edit"
                    onClick={() => onEdit(category)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="kt-category-toggle"
                    onClick={() => onToggle(category)}
                  >
                    {category.isActive ? "Nonaktifkan" : "Aktifkan"}
                  </button>

                  <button
                    type="button"
                    className="kt-category-delete"
                    onClick={() => onDelete(category)}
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
