import type { Promotion } from "@kampong-tenga/firebase";

type Props = {
  promotions: Promotion[];
  onEdit: (promotion: Promotion) => void;
  onToggle: (promotion: Promotion) => void;
  onDelete: (promotion: Promotion) => void;
};

function rupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function getBenefit(promotion: Promotion) {
  if (promotion.promotionType === "free_shipping") {
    return "Gratis Ongkir";
  }

  return promotion.discountType === "percentage"
    ? `${promotion.discountValue}%`
    : rupiah(promotion.discountValue);
}

function getCondition(promotion: Promotion) {
  if (promotion.promotionType === "free_shipping") {
    const condition = promotion.freeShippingCondition ?? "none";

    if (condition === "specific_menu") {
      return `${promotion.freeShippingMenuIds?.length ?? 0} menu pilihan`;
    }

    if (condition === "minimum_purchase") {
      return `Min. ${rupiah(promotion.freeShippingMinPurchase ?? 0)}`;
    }

    return "Tanpa minimal pembelian";
  }

  return promotion.minPurchase > 0
    ? rupiah(promotion.minPurchase)
    : "Tanpa minimal";
}

export default function PromotionTable({
  promotions,
  onEdit,
  onToggle,
  onDelete,
}: Props) {
  if (promotions.length === 0) {
    return (
      <div className="kt-promo-message">
        Belum ada promosi yang sesuai.
      </div>
    );
  }

  return (
    <div className="kt-promo-table-scroll">
      <table className="kt-promo-table">
        <thead>
          <tr>
            <th>Nama Promosi</th>
            <th>Keuntungan</th>
            <th>Syarat</th>
            <th>Periode</th>
            <th>Status</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {promotions.map((promotion) => (
            <tr key={promotion.id}>
              <td>
                <div className="kt-promo-table-name">
                  <strong>{promotion.name}</strong>
                  {promotion.description && <small>{promotion.description}</small>}
                </div>
              </td>
              <td>
                <span className="kt-promo-discount">
                  {getBenefit(promotion)}
                </span>
              </td>
              <td>{getCondition(promotion)}</td>
              <td>
                <span>{promotion.startDate}</span>
                <small className="kt-promo-table-date">
                  sampai {promotion.endDate}
                </small>
              </td>
              <td>
                <span className={`kt-promo-status ${promotion.isActive ? "active" : "inactive"}`}>
                  {promotion.isActive ? "Aktif" : "Nonaktif"}
                </span>
              </td>
              <td>
                <div className="kt-promo-actions">
                  <button type="button" onClick={() => onEdit(promotion)}>
                    Edit
                  </button>
                  <button type="button" onClick={() => onToggle(promotion)}>
                    {promotion.isActive ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                  <button
                    type="button"
                    className="danger"
                    onClick={() => onDelete(promotion)}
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