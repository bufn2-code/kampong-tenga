
export type IconName =
  | "grid"
  | "receipt"
  | "utensils"
  | "layers"
  | "tag"
  | "users"
  | "settings"
  | "search"
  | "bell"
  | "chevron"
  | "arrow-up"
  | "arrow-down"
  | "calendar"
  | "plus"
  | "more"
  | "clock"
  | "check"
  | "truck"
  | "shopping-bag"
  | "image";

export type OrderStatus =
  | "Menunggu"
  | "Diproses"
  | "Siap"
  | "Diantar"
  | "Selesai"
  | "Dibatalkan";

export type Order = {
  id: string;
  customer: string;
  initials: string;
  color: string;
  phone: string;
  type: "Delivery" | "Pickup";
  time: string;
  date: string;
  total: number;
  subtotal: number;
  deliveryFee: number;
  status: OrderStatus;
  paymentStatus: "Lunas" | "Belum dibayar";
  address: string;
  notes: string;
  items: {
    name: string;
    quantity: number;
    price: number;
  }[];
};

export type PageName =
  | "Dashboard"
  | "Pesanan"
  | "Menu"
  | "Kategori"
  | "Promosi"
  | "Pelanggan"
  | "Profil Administrator"
  | "Pengaturan"
  | "Tampilan Aplikasi";
