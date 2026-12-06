import type { OrderStatus } from "../../types";

type Props = {
  status: OrderStatus;
};

const statusClasses: Record<OrderStatus, string> = {
  Menunggu: "pending",
  Diproses: "in-progress",
  Siap: "ready",
  Diantar: "on-delivery",
  Selesai: "complete",
  Dibatalkan: "cancelled",
};

export default function StatusPill({ status }: Props) {
  return (
    <span className={`status-pill ${statusClasses[status]}`}>
      <i />
      {status}
    </span>
  );
}