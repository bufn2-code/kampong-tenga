import type { Order } from "../../types";
import Icon from "../common/Icon";
import OrderTable from "../orders/OrderTable";

type Props = {
  orders: Order[];
  onSelectOrder: (order: Order) => void;
  onViewAll: () => void;
};

export default function RecentOrders({
  orders,
  onSelectOrder,
  onViewAll,
}: Props) {
  return (
    <section className="surface orders-card">
      <div className="surface-heading orders-heading">
        <div>
          <h2>Pesanan terbaru</h2>
          <p>Pantau dan kelola pesanan yang masuk</p>
        </div>

        <button
          className="outline-button"
          type="button"
          onClick={onViewAll}
        >
          Lihat semua pesanan
          <Icon name="chevron" size={16} />
        </button>
      </div>

      <OrderTable
        orders={orders.slice(0, 4)}
        compact
        onSelect={onSelectOrder}
      />

      <div className="table-footer">
        <span>
          Menampilkan <strong>4</strong> dari{" "}
          <strong>128</strong> pesanan
        </span>

        <button className="text-action" onClick={onViewAll}>
          Buka halaman pesanan
          <Icon name="chevron" size={14} />
        </button>
      </div>
    </section>
  );
}