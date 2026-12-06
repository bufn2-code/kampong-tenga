
import { useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import type { Order, PageName } from "../../types";
import type { AdminRole } from "@kampong-tenga/firebase";
import Icon from "../common/Icon";
import AdminAccountMenu from "./AdminAccountMenu";

type Props = {
  currentPage: string;
  user: User;
  role: AdminRole;
  orders: Order[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onLogout: () => void;
  onNavigate: (page: PageName) => void;
  onSelectOrder: (order: Order) => void;
};

export default function Header({
  currentPage,
  user,
  role,
  orders,
  searchQuery,
  onSearchChange,
  onLogout,
  onNavigate,
  onSelectOrder,
}: Props) {
  const [notificationOpen, setNotificationOpen] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  const pendingOrders = orders.filter(
    (order) => order.status === "Menunggu",
  );

  const notificationCount = pendingOrders.length;

  useEffect(() => {
    if (!notificationOpen) return;

    function handleOutsideClick(event: PointerEvent) {
      const target = event.target;

      if (
        target instanceof Node &&
        notificationRef.current &&
        !notificationRef.current.contains(target)
      ) {
        setNotificationOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setNotificationOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [notificationOpen]);

  function openOrders() {
    setNotificationOpen(false);
    onNavigate("Pesanan");
  }

  function openOrderDetail(order: Order) {
    setNotificationOpen(false);
    onSelectOrder(order);
  }

  function formatCurrency(value: number) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(value);
  }

  return (
    <header className="topbar">
      <div className="mobile-brand">
        <div className="brand-mark">K</div>
        <strong>Kampong Tenga</strong>
      </div>

      <div className="breadcrumb">
        <span>Workspace</span>
        <Icon name="chevron" size={14} />
        <strong>{currentPage}</strong>
      </div>

      <div className="topbar-actions">
        <label className="search-box">
          <Icon name="search" size={18} />

          <input
            type="search"
            placeholder="Cari ID atau pelanggan..."
            aria-label="Cari pesanan"
            value={searchQuery}
            onChange={(event) =>
              onSearchChange(event.target.value)
            }
          />

          <kbd>Ctrl K</kbd>
        </label>

        <div
          className="notification-menu"
          ref={notificationRef}
        >
          <button
            type="button"
            className="icon-button notification"
            aria-label="Notifikasi"
            aria-expanded={notificationOpen}
            title="Notifikasi"
            onClick={() =>
              setNotificationOpen((current) => !current)
            }
          >
            <Icon name="bell" size={20} />

            {notificationCount > 0 && (
              <span className="notification-count">
                {notificationCount > 9
                  ? "9+"
                  : notificationCount}
              </span>
            )}
          </button>

          {notificationOpen && (
            <div className="notification-dropdown">
              <div className="notification-heading">
                <div>
                  <strong>Notifikasi</strong>
                  <span>
                    {notificationCount > 0
                      ? `${notificationCount} pesanan menunggu`
                      : "Tidak ada pesanan baru"}
                  </span>
                </div>

                <button
                  type="button"
                  className="notification-close"
                  aria-label="Tutup notifikasi"
                  onClick={() => setNotificationOpen(false)}
                >
                  ×
                </button>
              </div>

              <div className="notification-list">
                {pendingOrders.length > 0 ? (
                  pendingOrders.map((order) => (
                    <button
                      type="button"
                      className="notification-item"
                      key={order.id}
                      onClick={() => openOrderDetail(order)}
                    >
                      <span className="notification-item-icon">
                        <Icon name="receipt" size={18} />
                      </span>

                      <span className="notification-item-content">
                        <strong>
                          Pesanan baru {order.id}
                        </strong>
                        <span>{order.customer}</span>
                        <span className="notification-item-meta">
                          {order.time} · {formatCurrency(order.total)}
                        </span>
                      </span>

                      <span className="notification-unread-dot" />
                    </button>
                  ))
                ) : (
                  <div className="notification-empty">
                    <span className="notification-empty-icon">
                      <Icon name="check" size={22} />
                    </span>

                    <strong>Semua pesanan tertangani</strong>

                    <p>
                      Saat ini tidak ada pesanan yang
                      menunggu konfirmasi.
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="notification-footer"
                onClick={openOrders}
              >
                Lihat semua pesanan
                <Icon name="chevron" size={14} />
              </button>
            </div>
          )}
        </div>

        <div className="topbar-divider" />

        <AdminAccountMenu
          user={user}
          role={role}
          onLogout={onLogout}
          onNavigate={onNavigate}
        />
      </div>
    </header>
  );
}
