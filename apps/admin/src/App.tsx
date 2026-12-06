
import { useEffect, useRef, useState } from "react";

import { useAdminAuth } from "./features/auth/useAdminAuth";

import AdminLayout from "./components/layout/AdminLayout";
import NotificationProvider from "./components/feedback/NotificationProvider";

import Dashboard from "./pages/Dashboard";
import Orders from "./pages/Orders";
import Menu from "./pages/Menu";
import Categories from "./pages/Categories";
import Promotions from "./pages/Promotions";
import Customers from "./pages/Customers";
import AdminProfile from "./pages/AdminProfile";
import Settings from "./pages/Settings";
import AppAppearance from "./pages/AppAppearance";
import OrderDetailModal from "./components/orders/OrderDetailModal";
import NewOrderAlert from "./components/orders/NewOrderAlert";
import "./components/orders/NewOrderAlert.css";

import {
  subscribeAllOrders,
  updateCustomerOrderStatus,
} from "@kampong-tenga/firebase";
import { db } from "./lib/firebase";

import type {
  Order,
  OrderStatus,
  PageName,
} from "./types";

import type { AdminPermission } from "@kampong-tenga/firebase";

import "./App.css";

const PAGE_STORAGE_KEY = "kampong-tenga-admin-current-page";

const VALID_PAGES: PageName[] = [
  "Dashboard",
  "Pesanan",
  "Menu",
  "Kategori",
  "Promosi",
  "Pelanggan",
  "Profil Administrator",
  "Pengaturan",
  "Tampilan Aplikasi",
];

function getInitialPage(): PageName {
  try {
    const savedPage = localStorage.getItem(PAGE_STORAGE_KEY);

    if (
      savedPage &&
      VALID_PAGES.includes(savedPage as PageName)
    ) {
      return savedPage as PageName;
    }
  } catch (error) {
    console.warn("Gagal membaca halaman terakhir:", error);
  }

  return "Dashboard";
}


function playNewOrderSound(context: AudioContext) {
  const notes = [
    { frequency: 880, start: 0 },
    { frequency: 1174.66, start: 0.18 },
    { frequency: 1567.98, start: 0.36 },
  ];

  for (const note of notes) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const startAt = context.currentTime + note.start;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(note.frequency, startAt);

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(0.22, startAt + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.20);

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start(startAt);
    oscillator.stop(startAt + 0.22);
  }
}
function App() {
  const {
    currentUser,
    authLoading,
    adminChecking,
    adminAllowed,
    adminRole,
    adminPermissions,
    authError,
    login: handleGoogleLogin,
    logout: handleLogout,
  } = useAdminAuth();

  const [currentPage, setCurrentPage] =
    useState<PageName>(getInitialPage);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedOrder, setSelectedOrder] =
    useState<Order | null>(null);

  const [openReceiptOnly, setOpenReceiptOnly] =
    useState(false);

  const knownOrderIdsRef = useRef<Set<string> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const [soundEnabled, setSoundEnabled] = useState(false);
  const [newOrderAlert, setNewOrderAlert] = useState<{
    order: Order;
    count: number;
  } | null>(null);
  useEffect(() => {
    if (!adminAllowed || !adminRole) return;

    setOrdersLoading(true);
    setOrdersError("");
    knownOrderIdsRef.current = null;

    const unsubscribe = subscribeAllOrders(
      db,
      (result) => {
        const incomingOrders = result as Order[];
        const incomingIds = new Set(
          incomingOrders.map((order) => order.id),
        );

        if (knownOrderIdsRef.current === null) {
          // Snapshot pertama hanya menjadi data awal.
          // Pesanan lama tidak memicu popup atau suara.
          knownOrderIdsRef.current = incomingIds;
        } else {
          const newOrders = incomingOrders.filter(
            (order) => !knownOrderIdsRef.current?.has(order.id),
          );

          knownOrderIdsRef.current = incomingIds;

          if (newOrders.length > 0) {
            setNewOrderAlert({
              order: newOrders[0],
              count: newOrders.length,
            });

            const audioContext = audioContextRef.current;

            if (audioContext?.state === "running") {
              playNewOrderSound(audioContext);
            }
          }
        }

        setOrders(incomingOrders);
        setOrdersLoading(false);
        setOrdersError("");
      },
      (error) => {
        console.error("Gagal memuat pesanan Firestore:", error);
        setOrdersError(
          "Data pesanan gagal dimuat. Periksa koneksi dan izin akses administrator.",
        );
        setOrdersLoading(false);
      },
    );

    return unsubscribe;
  }, [adminAllowed, adminRole]);

  useEffect(() => {
    if (!adminAllowed || !adminRole) return;

    const unlockAudio = () => {
      try {
        if (!audioContextRef.current) {
          audioContextRef.current = new AudioContext();
        }

        void audioContextRef.current.resume()
          .then(() => setSoundEnabled(true))
          .catch((error) => {
            console.warn("Audio notifikasi belum aktif:", error);
          });
      } catch (error) {
        console.warn("Browser tidak mendukung audio notifikasi:", error);
      }
    };

    document.addEventListener("pointerdown", unlockAudio, {
      once: true,
    });

    document.addEventListener("keydown", unlockAudio, {
      once: true,
    });

    return () => {
      document.removeEventListener("pointerdown", unlockAudio);
      document.removeEventListener("keydown", unlockAudio);
    };
  }, [adminAllowed, adminRole]);
  useEffect(() => {
    setSelectedOrder((currentOrder) => {
      if (!currentOrder) return null;

      return (
        orders.find((order) => order.id === currentOrder.id) ??
        currentOrder
      );
    });
  }, [orders]);

  function hasPageAccess(page: PageName): boolean {
    if (adminRole === "owner") return true;

    if (page === "Profil Administrator") return true;

    if (page === "Pengaturan" || page === "Tampilan Aplikasi") return false;

    return adminPermissions.includes(
      page as AdminPermission,
    );
  }

  const fallbackPage: PageName =
    adminRole === "owner"
      ? "Dashboard"
      : adminPermissions[0] ?? "Profil Administrator";

  const effectivePage = hasPageAccess(currentPage)
    ? currentPage
    : fallbackPage;

  useEffect(() => {
    if (adminRole && effectivePage !== currentPage) {
      setCurrentPage(effectivePage);
      setSelectedOrder(null);
      setOpenReceiptOnly(false);
    }
  }, [adminRole, effectivePage, currentPage]);

  useEffect(() => {
    try {
      localStorage.setItem(PAGE_STORAGE_KEY, effectivePage);
    } catch (error) {
      console.warn("Gagal menyimpan halaman terakhir:", error);
    }
  }, [effectivePage]);

  async function updateOrderStatus(
    orderId: string,
    status: OrderStatus,
  ): Promise<void> {
    await updateCustomerOrderStatus(db, orderId, status);
  }


  function navigateTo(page: PageName) {
    if (!hasPageAccess(page)) {
      setCurrentPage(fallbackPage);
      setSelectedOrder(null);
      setOpenReceiptOnly(false);
      return;
    }

    setCurrentPage(page);
    setSelectedOrder(null);
    setOpenReceiptOnly(false);
  }

  function openOrdersPage() {
    if (!hasPageAccess("Pesanan")) return;

    setCurrentPage("Pesanan");
    setStatusFilter("Semua");
    setSelectedOrder(null);
    setOpenReceiptOnly(false);
  }

  function openNotificationOrder(order: Order) {
    if (!hasPageAccess("Pesanan")) return;

    setNewOrderAlert(null);
    setCurrentPage("Pesanan");
    setStatusFilter("Semua");
    setSearchQuery("");
    setSelectedOrder(order);
    setOpenReceiptOnly(false);
  }

  function openOrderDetail(order: Order) {
    setSelectedOrder(order);
    setOpenReceiptOnly(false);
  }

  function openOrderReceipt(order: Order) {
    if (order.status !== "Selesai") return;

    setSelectedOrder(order);
    setOpenReceiptOnly(true);
  }

  function closeOrderModal() {
    setSelectedOrder(null);
    setOpenReceiptOnly(false);
  }

  if (authLoading) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <div className="brand-mark">K</div>
          <h1>Kampong Tenga</h1>
          <p>Memulihkan sesi login...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <div className="brand-mark">K</div>
          <h1>Kampong Tenga</h1>
          <p>Masuk ke panel administrasi restoran.</p>

          {authError && (
            <p className="auth-error">{authError}</p>
          )}

          <button
            type="button"
            className="primary-button"
            onClick={handleGoogleLogin}
          >
            Masuk dengan Google
          </button>
        </div>
      </div>
    );
  }

  if (adminChecking) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <div className="brand-mark">K</div>
          <h1>Verifikasi Admin</h1>
          <p>Memeriksa hak akses administrator...</p>
        </div>
      </div>
    );
  }

  if (!adminAllowed || !adminRole) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <div className="brand-mark">K</div>
          <h1>Akses Administrator</h1>

          <p>
            Akun berhasil login, tetapi belum memiliki
            hak akses administrator yang aktif.
          </p>

          {authError && (
            <p className="auth-error">{authError}</p>
          )}

          <div className="uid-box">
            <strong>Firebase UID</strong>
            <code>{currentUser.uid}</code>
          </div>

          <button
            type="button"
            className="outline-button"
            onClick={() =>
              navigator.clipboard.writeText(currentUser.uid)
            }
          >
            Salin UID
          </button>

          <button
            type="button"
            className="outline-button"
            onClick={handleLogout}
          >
            Keluar
          </button>
        </div>
      </div>
    );
  }

  return (
    <NotificationProvider>
      <AdminLayout
        currentPage={effectivePage}
        user={currentUser}
        role={adminRole}
        permissions={adminPermissions}
        orders={orders}
        searchQuery={searchQuery}
        onNavigate={navigateTo}
        onSearchChange={setSearchQuery}
        onLogout={handleLogout}
        onSelectOrder={openNotificationOrder}
      >
        {effectivePage === "Dashboard" ? (
          <Dashboard
            orders={orders}
            onViewOrders={openOrdersPage}
            onSelectOrder={openOrderDetail}
          />
        ) : effectivePage === "Pesanan" ? (
          <>
            {ordersLoading && (
              <div className="page-content">
                <p>Memuat pesanan dari database...</p>
              </div>
            )}

            {ordersError && (
              <div className="page-content">
                <p role="alert" className="auth-error">
                  {ordersError}
                </p>
              </div>
            )}

            <Orders
            orders={orders}
            statusFilter={statusFilter}
            searchQuery={searchQuery}
            onStatusFilterChange={setStatusFilter}
            onSearchChange={setSearchQuery}
            onSelectOrder={openOrderDetail}
            onPrintReceipt={openOrderReceipt}
            />
          </>
        ) : effectivePage === "Menu" ? (
          <Menu />
        ) : effectivePage === "Kategori" ? (
          <Categories />
        ) : effectivePage === "Promosi" ? (
          <Promotions />
        ) : effectivePage === "Pelanggan" ? (
          <Customers />
        ) : effectivePage === "Profil Administrator" ? (
          <AdminProfile
            user={currentUser}
            onLogout={handleLogout}
          />
        ) : effectivePage === "Pengaturan" &&
          adminRole === "owner" ? (
          <Settings />
        ) : effectivePage === "Tampilan Aplikasi" &&
          adminRole === "owner" ? (
          <AppAppearance />
        ) : (
          <div className="page-content">
            <section className="page-heading">
              <div>
                <div className="eyebrow">KAMPONG TENGA</div>
                <h1>{effectivePage}</h1>
                <p>
                  Halaman ini belum memiliki fitur pengelolaan.
                </p>
              </div>
            </section>
          </div>
        )}

        {selectedOrder && (
          <OrderDetailModal
            order={selectedOrder}
            onClose={closeOrderModal}
            onUpdateStatus={updateOrderStatus}
            openReceiptOnly={openReceiptOnly}
          />
        )}

        {newOrderAlert && (
          <NewOrderAlert
            order={newOrderAlert.order}
            count={newOrderAlert.count}
            soundEnabled={soundEnabled}
            onEnableSound={() => {
              try {
                if (!audioContextRef.current) {
                  audioContextRef.current = new AudioContext();
                }

                void audioContextRef.current.resume().then(() => {
                  setSoundEnabled(true);

                  if (audioContextRef.current) {
                    playNewOrderSound(audioContextRef.current);
                  }
                });
              } catch (error) {
                console.error("Gagal mengaktifkan suara:", error);
              }
            }}
            onViewOrder={openNotificationOrder}
            onClose={() => setNewOrderAlert(null)}
          />
        )}
      </AdminLayout>
    </NotificationProvider>
  );
}

export default App;





