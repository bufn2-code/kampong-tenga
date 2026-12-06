import type { Order } from "../../types";

type Props = {
  order: Order;
  count: number;
  soundEnabled: boolean;
  onEnableSound: () => void;
  onViewOrder: (order: Order) => void;
  onClose: () => void;
};

function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function NewOrderAlert({
  order,
  count,
  soundEnabled,
  onEnableSound,
  onViewOrder,
  onClose,
}: Props) {
  return (
    <div className="kt-new-order-backdrop">
      <section
        className="kt-new-order-alert"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="kt-new-order-title"
        aria-describedby="kt-new-order-description"
      >
        <div className="kt-new-order-icon">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path
              d="M24 5 43 39H5L24 5Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M24 17v10"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="24" cy="33" r="1.8" fill="currentColor" />
          </svg>
        </div>

        <div className="kt-new-order-label">PESANAN MASUK</div>

        <h2 id="kt-new-order-title">
          Ada pesanan baru!
        </h2>

        <p id="kt-new-order-description">
          {count > 1
            ? `Ada ${count} pesanan baru yang masuk.`
            : "Pelanggan baru saja membuat pesanan."}
        </p>

        <div className="kt-new-order-details">
          <div>
            <span>Nomor pesanan</span>
            <strong>{order.id}</strong>
          </div>

          <div>
            <span>Nama pelanggan</span>
            <strong>{order.customer}</strong>
          </div>

          <div>
            <span>Total pesanan</span>
            <strong>{formatRupiah(order.total)}</strong>
          </div>

          <div>
            <span>Status</span>
            <strong className="kt-new-order-status">
              {order.status}
            </strong>
          </div>
        </div>

        {!soundEnabled && (
          <button
            type="button"
            className="kt-new-order-sound"
            onClick={onEnableSound}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M4 10v4h4l5 4V6l-5 4H4Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M16 9a5 5 0 0 1 0 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
            Aktifkan suara notifikasi
          </button>
        )}

        {soundEnabled && (
          <div className="kt-new-order-sound-enabled">
            <span />
            Suara notifikasi aktif
          </div>
        )}

        <div className="kt-new-order-actions">
          <button
            type="button"
            className="kt-new-order-dismiss"
            onClick={onClose}
          >
            Tutup
          </button>

          <button
            type="button"
            className="kt-new-order-view"
            onClick={() => onViewOrder(order)}
          >
            Lihat pesanan
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="m9 18 6-6-6-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </section>
    </div>
  );
}
