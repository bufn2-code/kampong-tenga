import { useEffect, useMemo, useState } from "react";
import type { Order } from "../types";
import Icon from "../components/common/Icon";
import OrderSummary from "../components/orders/OrderSummary";
import OrderFilters from "../components/orders/OrderFilters";
import OrderSearch from "../components/orders/OrderSearch";
import OrderTable from "../components/orders/OrderTable";

type Props = {
  orders: Order[];
  statusFilter: string;
  searchQuery: string;
  onStatusFilterChange: (status: string) => void;
  onSearchChange: (value: string) => void;
  onSelectOrder: (order: Order) => void;
  onPrintReceipt: (order: Order) => void;
};

const ITEMS_PER_PAGE = 10;

export default function Orders({
  orders,
  statusFilter,
  searchQuery,
  onStatusFilterChange,
  onSearchChange,
  onSelectOrder,
  onPrintReceipt,
}: Props) {
  const [currentPage, setCurrentPage] = useState(1);

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "Semua" ||
        order.status === statusFilter;

      const matchesSearch =
        !query ||
        order.id.toLowerCase().includes(query) ||
        order.customer.toLowerCase().includes(query) ||
        order.phone.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [orders, statusFilter, searchQuery]);

  const totalOrders = filteredOrders.length;

  const totalPages = Math.max(
    1,
    Math.ceil(totalOrders / ITEMS_PER_PAGE),
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(
    startIndex + ITEMS_PER_PAGE,
    totalOrders,
  );

  const currentOrders = filteredOrders.slice(
    startIndex,
    endIndex,
  );

  return (
    <div className="page-content orders-page">
      <section className="page-heading">
        <div>
          <div className="eyebrow">OPERASIONAL RESTORAN</div>
          <h1>Pesanan</h1>
          <p>Pantau, periksa, dan kelola seluruh pesanan pelanggan.</p>
        </div>

        <div className="heading-actions">
          <button className="date-button" type="button">
            <Icon name="calendar" size={17} />
            2 Desember 2026
          </button>
        </div>
      </section>

      <OrderSummary
        orders={orders}
        statusFilter={statusFilter}
        onFilterChange={onStatusFilterChange}
      />

      <section className="surface order-management-card">
        <div className="order-management-heading">
          <div>
            <h2>Daftar Semua Pesanan</h2>
            <p>
              Semua pesanan pelanggan, termasuk yang menunggu,
              diproses, dikirim, selesai, dan dibatalkan.
            </p>
          </div>

          <span className="live-label">
            <i />
            Live
          </span>
        </div>

        <div className="order-toolbar">
          <OrderFilters
            orders={orders}
            statusFilter={statusFilter}
            onFilterChange={onStatusFilterChange}
          />

          <OrderSearch
            value={searchQuery}
            onChange={onSearchChange}
          />
        </div>

        <OrderTable
          orders={currentOrders}
          compact
          onSelect={onSelectOrder}
          onPrintReceipt={onPrintReceipt}
        />

        <div className="orders-pagination">
          <div className="orders-pagination-info">
            {totalOrders === 0 ? (
              <span>Tidak ada pesanan yang cocok.</span>
            ) : (
              <span>
                Menampilkan <strong>{startIndex + 1}-{endIndex}</strong>{" "}
                dari <strong>{totalOrders}</strong> pesanan
              </span>
            )}

            <span className="orders-pagination-note">
              10 pesanan per halaman
            </span>
          </div>

          <div className="orders-pagination-controls">
            <button
              type="button"
              className="orders-page-button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((page) => page - 1)}
            >
              <span>‹</span>
              Sebelumnya
            </button>

            <span className="orders-page-indicator">
              Halaman <strong>{currentPage}</strong> dari{" "}
              <strong>{totalPages}</strong>
            </span>

            <button
              type="button"
              className="orders-page-button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((page) => page + 1)}
            >
              Berikutnya
              <span>›</span>
            </button>
          </div>
        </div>
      </section>

      <footer className="page-footer">
        <span>© {new Date().getFullYear()} Kampong Tenga</span>
        <span>Restaurant Management System</span>
      </footer>
    </div>
  );
}