import { db } from "../../lib/firebase";
import { DEFAULT_APP_APPEARANCE, subscribeAppAppearance } from "@kampong-tenga/firebase";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { User } from "firebase/auth";
import type { PageName, Order } from "../../types";
import type {
  AdminRole,
  AdminPermission,
} from "@kampong-tenga/firebase";

import Sidebar from "./Sidebar";
import Header from "./Header";

type Props = {
  children: ReactNode;
  currentPage: string;
  user: User;
  role: AdminRole;
  permissions: AdminPermission[];
  orders: Order[];
  searchQuery: string;
  onNavigate: (page: PageName) => void;
  onSearchChange: (value: string) => void;
  onLogout: () => void;
  onSelectOrder: (order: Order) => void;
};

export default function AdminLayout({
  children,
  currentPage,
  user,
  role,
  permissions,
  orders,
  searchQuery,
  onNavigate,
  onSearchChange,
  onLogout,
  onSelectOrder,
}: Props) {
  const [appearance, setAppearance] = useState(DEFAULT_APP_APPEARANCE);

  useEffect(() => {
    return subscribeAppAppearance(db, setAppearance);
  }, []);

  useEffect(() => {
    let favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!favicon) {
      favicon = document.createElement("link");
      favicon.rel = "icon";
      document.head.appendChild(favicon);
    }

    if (appearance.adminFaviconUrl) {
      favicon.href = appearance.adminFaviconUrl;
    }
  }, [appearance.adminFaviconUrl]);

  const pendingOrders = orders.filter(
    (order) => order.status === "Menunggu",
  ).length;

  return (
    <div className="admin-shell">
      <Sidebar logoUrl={appearance.adminLogoUrl}
        currentPage={currentPage}
        pendingOrders={pendingOrders}
        role={role}
        permissions={permissions}
        onNavigate={onNavigate}
      />

      <main className="main-area">
        <Header
          currentPage={currentPage}
          user={user}
          role={role}
          orders={orders}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          onLogout={onLogout}
          onNavigate={onNavigate}
          onSelectOrder={onSelectOrder}
        />

        {children}
      </main>
    </div>
  );
}

