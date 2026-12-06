import type { PageName, IconName } from "../../types";
import type {
  AdminRole,
  AdminPermission,
} from "@kampong-tenga/firebase";
import Icon from "../common/Icon";

type Props = {
  currentPage: string;
  pendingOrders: number;
  role: AdminRole;
  permissions: AdminPermission[];
  onNavigate: (page: PageName) => void;
  logoUrl?: string;
};

const navItems: {
  label: AdminPermission;
  icon: IconName;
}[] = [
  { label: "Dashboard", icon: "grid" },
  { label: "Pesanan", icon: "receipt" },
  { label: "Menu", icon: "utensils" },
  { label: "Kategori", icon: "layers" },
  { label: "Promosi", icon: "tag" },
  { label: "Pelanggan", icon: "users" },
];

export default function Sidebar({
  currentPage,
  pendingOrders,
  role,
  permissions,
  onNavigate,
  logoUrl = "",
}: Props) {
  const visibleItems =
    role === "owner"
      ? navItems
      : navItems.filter((item) =>
          permissions.includes(item.label),
        );

  return (
    <aside className="sidebar">
      <a
        className="brand"
        href="#"
        onClick={(event) => {
          event.preventDefault();
          onNavigate("Dashboard");
        }}
      >
        <div className="brand-mark">
          {logoUrl ? <img src={logoUrl} alt="Logo Kampong Tenga" /> : "K"}
        </div>

        <div className="brand-copy">
          <strong>Kampong Tenga</strong>
          <span>Restaurant management</span>
        </div>
      </a>

      <div className="sidebar-label">WORKSPACE</div>

      <div className="workspace-switch">
        <div className="workspace-avatar">KT</div>

        <div className="workspace-copy">
          <strong>Kampong Tenga</strong>
          <span>Restaurant</span>
        </div>

        <span className="workspace-chevron">
          <Icon name="chevron" size={16} />
        </span>
      </div>

      <div className="nav-group">
        <div className="sidebar-label">MENU UTAMA</div>

        {visibleItems.map((item) => (
          <button
            type="button"
            key={item.label}
            className={`nav-link ${
              currentPage === item.label ? "selected" : ""
            }`}
            onClick={() => onNavigate(item.label)}
          >
            <Icon name={item.icon} size={19} />
            <span>{item.label}</span>

            {item.label === "Pesanan" && (
              <span className="nav-badge">
                {pendingOrders.toString().padStart(2, "0")}
              </span>
            )}
          </button>
        ))}
      </div>

      {role === "owner" && (
        <div className="sidebar-bottom">
          <div className="sidebar-label">PREFERENSI</div>

          <button
            type="button"
            className={`nav-link ${
              currentPage === "Pengaturan" ? "selected" : ""
            }`}
            onClick={() => onNavigate("Pengaturan")}
          >
            <Icon name="settings" size={19} />
            <span>Pengaturan</span>
          </button>
          <button
            type="button"
            className={`nav-link ${
              currentPage === "Tampilan Aplikasi" ? "selected" : ""
            }`}
            onClick={() => onNavigate("Tampilan Aplikasi")}
          >
            <Icon name="image" size={19} />
            <span>Tampilan Aplikasi</span>
          </button>
        </div>
      )}
    </aside>
  );
}