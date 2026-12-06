import type { Order } from "../types";
import Icon from "../components/common/Icon";
import StatsGrid from "../components/dashboard/StatsGrid";
import SalesChart from "../components/dashboard/SalesChart";
import OrderDistribution from "../components/dashboard/OrderDistribution";
import RecentOrders from "../components/dashboard/RecentOrders";

type Props = {
  orders: Order[];
  onViewOrders: () => void;
  onSelectOrder: (order: Order) => void;
};

export default function Dashboard({
  orders,
  onViewOrders,
  onSelectOrder,
}: Props) {
  return (
    <div className="page-content">
      <section className="page-heading">
        <div>
          <div className="eyebrow">RINGKASAN RESTORAN</div>
          <h1>Dashboard</h1>
          <p>
            Selamat datang kembali. Berikut aktivitas restoran hari ini.
          </p>
        </div>

        <div className="heading-actions">
          <button className="date-button" type="button">
            <Icon name="calendar" size={17} />
            2 Desember 2026
          </button>

          <button
            className="primary-button"
            type="button"
            onClick={onViewOrders}
          >
            <Icon name="plus" size={18} />
            Lihat pesanan
          </button>
        </div>
      </section>

      <StatsGrid />

      <section className="middle-grid">
        <SalesChart />
        <OrderDistribution />
      </section>

      <RecentOrders
        orders={orders}
        onSelectOrder={onSelectOrder}
        onViewAll={onViewOrders}
      />

      <footer className="page-footer">
        <span>© 2026 Kampong Tenga</span>
        <span>Restaurant Management System</span>
      </footer>
    </div>
  );
}