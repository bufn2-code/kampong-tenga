
import type { Order } from "../../types";
import Icon from "../common/Icon";
import StatusPill from "../common/StatusPill";

type Props = {
  orders: Order[];
  compact?: boolean;
  onSelect: (order: Order) => void;
  onPrintReceipt?: (order: Order) => void;
};

export function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function OrderTable({
  orders,
  compact = false,
  onSelect,
  onPrintReceipt,
}: Props) {
  return (
    <div className="table-scroll">
      <table className="orders-table">
        <thead>
          <tr>
            <th>ID PESANAN</th>
            <th>PELANGGAN</th>
            <th>JENIS</th>
            <th>WAKTU</th>
            <th>TOTAL</th>
            <th>STATUS</th>
            <th>AKSI</th>
          </tr>
        </thead>

        <tbody>
          {orders.length === 0 ? (
            <tr>
              <td colSpan={7} className="empty-table">
                Tidak ada pesanan yang cocok.
              </td>
            </tr>
          ) : (
            orders.map((order) => (
              <tr
                key={order.id}
                className="clickable-row"
                onClick={() => onSelect(order)}
              >
                <td className="order-code">{order.id}</td>

                <td>
                  <div className="customer-cell">
                    <div className={`customer-avatar ${order.color}`}>
                      {order.initials}
                    </div>
                    <strong>{order.customer}</strong>
                  </div>
                </td>

                <td>
                  <span className="type-cell">
                    <Icon
                      name={
                        order.type === "Delivery"
                          ? "truck"
                          : "shopping-bag"
                      }
                      size={16}
                    />
                    {order.type}
                  </span>
                </td>

                <td className="muted-cell">{order.time}</td>

                <td className="amount-cell">
                  {formatRupiah(order.total)}
                </td>

                <td>
                  <StatusPill status={order.status} />
                </td>

                <td>
                  <div className="order-row-actions">
                    {onPrintReceipt && order.status === "Selesai" && (
                      <button
                        type="button"
                        className="icon-button row-more row-print"
                        title="Cetak ulang struk"
                        aria-label={`Cetak ulang struk ${order.id}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          onPrintReceipt(order);
                        }}
                      >
                        <Icon name="receipt" size={17} />
                      </button>
                    )}

                    <button
                      type="button"
                      className="icon-button row-more"
                      title="Lihat detail pesanan"
                      aria-label={`Lihat ${order.id}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onSelect(order);
                      }}
                    >
                      <Icon name="chevron" size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {!compact && (
        <div className="table-footer">
          <span>
            Menampilkan <strong>{orders.length}</strong> pesanan
          </span>

          <span className="demo-note">
            Data contoh · Belum terhubung ke database
          </span>
        </div>
      )}
    </div>
  );
}
