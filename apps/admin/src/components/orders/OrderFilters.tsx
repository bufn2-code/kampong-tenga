import type { Order, OrderStatus } from "../../types";
import { statusOptions } from "../../data/orders";

type Props = {
  orders: Order[];
  statusFilter: string;
  onFilterChange: (status: string) => void;
};

const badgeStatuses: OrderStatus[] = [
  "Menunggu",
  "Diproses",
  "Siap",
  "Diantar",
];

export default function OrderFilters({
  orders,
  statusFilter,
  onFilterChange,
}: Props) {
  const statusCounts: Record<OrderStatus, number> = {
    Menunggu: orders.filter((order) => order.status === "Menunggu").length,
    Diproses: orders.filter((order) => order.status === "Diproses").length,
    Siap: orders.filter((order) => order.status === "Siap").length,
    Diantar: orders.filter((order) => order.status === "Diantar").length,
    Selesai: orders.filter((order) => order.status === "Selesai").length,
    Dibatalkan: orders.filter((order) => order.status === "Dibatalkan").length,
  };

  return (
    <div className="order-tabs">
      {["Semua", ...statusOptions].map((status) => {
        const showCount = badgeStatuses.includes(status as OrderStatus);
        const count = showCount ? statusCounts[status as OrderStatus] : null;

        return (
          <button
            type="button"
            key={status}
            className={statusFilter === status ? "active" : ""}
            onClick={() => onFilterChange(status as OrderStatus | "Semua")}
          >
            {status}
            {count !== null && (
              <span className="order-tab-count">{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}