import type { IconName } from "../types";

export const dashboardStats: {
  label: string;
  value: string;
  change: string;
  trend: "up" | "down";
  note: string;
  icon: IconName;
}[] = [
  {
    label: "Total pesanan",
    value: "128",
    change: "12,8%",
    trend: "up",
    note: "dari periode sebelumnya",
    icon: "receipt",
  },
  {
    label: "Pendapatan hari ini",
    value: "Rp 2,45 jt",
    change: "8,2%",
    trend: "up",
    note: "dari periode sebelumnya",
    icon: "shopping-bag",
  },
  {
    label: "Pelanggan baru",
    value: "36",
    change: "4,6%",
    trend: "up",
    note: "dari periode sebelumnya",
    icon: "users",
  },
  {
    label: "Pesanan tertunda",
    value: "08",
    change: "2 pesanan",
    trend: "down",
    note: "perlu segera ditangani",
    icon: "clock",
  },
];

export const chartBars = [
  { day: "Sen", height: 42 },
  { day: "Sel", height: 62 },
  { day: "Rab", height: 51 },
  { day: "Kam", height: 76 },
  { day: "Jum", height: 57 },
  { day: "Sab", height: 91 },
  { day: "Min", height: 68 },
];