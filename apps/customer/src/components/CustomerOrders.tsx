import { useEffect, useState } from "react";
import {
  subscribeCustomerOrders,
} from "@kampong-tenga/firebase";
import type { CustomerOrder } from "@kampong-tenga/firebase";
import { auth, db } from "../lib/firebase";
import "./CustomerOrders.css";

type OrderTab = "active" | "history";

function rupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function orderDate(value: unknown) {
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate().toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return "Baru saja";
}

function isHistoryOrder(order: CustomerOrder) {
  return order.status === "Selesai" || order.status === "Dibatalkan";
}

function statusClass(status: string) {
  switch (status) {
    case "Selesai":
      return "done";
    case "Dibatalkan":
      return "cancelled";
    case "Diantar":
    case "Dikirim":
      return "delivery";
    case "Diproses":
    case "Siap":
      return "processing";
    default:
      return "waiting";
  }
}

export default function CustomerOrders() {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<OrderTab>("active");

  useEffect(() => {
    const user = auth.currentUser;

    if (!user) {
      setError("Sesi login tidak ditemukan.");
      setLoading(false);
      return;
    }

    const unsubscribe = subscribeCustomerOrders(
      db,
      user.uid,
      (result) => {
        setOrders(result);
        setLoading(false);
        setError("");
      },
      (err) => {
        console.error("Gagal memuat pesanan:", err);
        setError("Pesanan belum dapat dimuat. Silakan coba lagi.");
        setLoading(false);
      },
    );

    return unsubscribe;
  }, []);

  const activeOrders = orders.filter((order) => !isHistoryOrder(order));
  const historyOrders = orders.filter(isHistoryOrder);

  const displayedOrders =
    activeTab === "active" ? activeOrders : historyOrders;

  return (
    <section className="customer-orders-page">
      <div className="customer-orders-heading">
        <span>AKTIVITAS AKUN</span>
        <h1>Pesanan Saya</h1>
        <p>Pantau status pesanan dan riwayat pengantaranmu.</p>
      </div>

      {!loading && !error && (
        <div
          className="customer-orders-tabs"
          role="tablist"
          aria-label="Kategori pesanan"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "active"}
            className={`customer-orders-tab ${
              activeTab === "active" ? "active" : ""
            }`}
            onClick={() => setActiveTab("active")}
          >
            <span>Pesanan</span>
            <span className="customer-orders-tab-count">
              {activeOrders.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "history"}
            className={`customer-orders-tab ${
              activeTab === "history" ? "active" : ""
            }`}
            onClick={() => setActiveTab("history")}
          >
            <span>Riwayat Pesanan</span>
            <span className="customer-orders-tab-count">
              {historyOrders.length}
            </span>
          </button>
        </div>
      )}

      {loading && (
        <div className="customer-orders-state">
          Memuat pesanan...
        </div>
      )}

      {error && (
        <div className="customer-orders-error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && displayedOrders.length === 0 && (
        <div className="customer-orders-empty">
          <div className="customer-orders-empty-icon">▤</div>
          <h2>
            {activeTab === "active"
              ? "Tidak ada pesanan aktif"
              : "Belum ada riwayat pesanan"}
          </h2>
          <p>
            {activeTab === "active"
              ? "Pesanan yang sedang diproses akan tampil di sini."
              : "Pesanan yang selesai atau dibatalkan akan tampil di sini."}
          </p>
        </div>
      )}

      {!loading && !error && displayedOrders.length > 0 && (
        <div className="customer-orders-list">
          {displayedOrders.map((order) => (
            <article className="customer-order-card" key={order.id}>
              <div className="customer-order-top">
                <div>
                  <span className="customer-order-date">
                    {orderDate(order.createdAt)}
                  </span>
                  <strong className="customer-order-id">
                    Pesanan #{order.id.slice(0, 8).toUpperCase()}
                  </strong>
                </div>

                <span
                  className={`customer-order-status ${statusClass(
                    order.status,
                  )}`}
                >
                  {order.status}
                </span>
              </div>

              <div className="customer-order-items">
                {order.items.map((item, index) => (
                  <div key={`${order.id}-${item.menuItemId}-${index}`}>
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <strong>
                      {rupiah(item.price * item.quantity)}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="customer-order-address">
                <span>Alamat pengantaran</span>
                <strong>{order.addressLabel}</strong>
                <p>{order.address}</p>
              </div>

              <div className="customer-order-bottom">
                <div>
                  <span>Pembayaran</span>
                  <strong>{order.paymentStatus}</strong>
                </div>

                <div className="customer-order-total">
                  <span>Total</span>
                  <strong>{rupiah(order.total)}</strong>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
