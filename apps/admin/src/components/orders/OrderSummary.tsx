
import type { Order } from "../../types";

type Props = {
  orders: Order[];
  statusFilter: string;
  onFilterChange: (status: string) => void;
};

export default function OrderSummary({
  orders,
  statusFilter,
  onFilterChange,
}: Props) {
  const summaries = [
    {
      label: "Semua pesanan",
      value: orders.length,
      key: "Semua",
      tone: "green",
    },
    {
      label: "Menunggu",
      value: orders.filter((order) => order.status === "Menunggu").length,
      key: "Menunggu",
      tone: "orange",
    },
    {
      label: "Diproses",
      value: orders.filter((order) => order.status === "Diproses").length,
      key: "Diproses",
      tone: "blue",
    },
    {
      label: "Selesai",
      value: orders.filter((order) => order.status === "Selesai").length,
      key: "Selesai",
      tone: "green",
    },
  ];

  return (
    <section className="order-summary-grid">
      {summaries.map((item) => (
        <button
          type="button"
          className={`order-summary-card ${
            statusFilter === item.key ? "active" : ""
          }`}
          key={item.key}
          onClick={() => onFilterChange(item.key)}
        >
          <span>{item.label}</span>
          <strong>{item.value.toString().padStart(2, "0")}</strong>
          <i className={`summary-indicator ${item.tone}`} />
        </button>
      ))}
    </section>
  );
}
