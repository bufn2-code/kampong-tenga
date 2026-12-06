
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  type Firestore,
} from "firebase/firestore";

export type ReceiptWidth = "58mm" | "80mm";

export type ReceiptSettings = {
  paperWidth: ReceiptWidth;

  storeName: string;
  receiptTitle: string;
  subtitle: string;
  address: string;
  phone: string;

  footerMessage: string;
  footerNote: string;

  labels: {
    orderNumber: string;
    dateTime: string;
    customer: string;
    customerPhone: string;
    orderType: string;
    address: string;
    paymentStatus: string;
    items: string;
    subtotal: string;
    deliveryFee: string;
    total: string;
    notes: string;
  };

  show: {
    storeName: boolean;
    subtitle: boolean;
    address: boolean;
    phone: boolean;
    orderNumber: boolean;
    dateTime: boolean;
    customer: boolean;
    customerPhone: boolean;
    orderType: boolean;
    deliveryAddress: boolean;
    paymentStatus: boolean;
    items: boolean;
    subtotal: boolean;
    deliveryFee: boolean;
    total: boolean;
    notes: boolean;
    footerMessage: boolean;
    footerNote: boolean;
  };
};

export const DEFAULT_RECEIPT_SETTINGS: ReceiptSettings = {
  paperWidth: "58mm",

  storeName: "KAMPONG TENGA",
  receiptTitle: "BUKTI TRANSAKSI",
  subtitle: "Terima pesanan dengan senang hati",
  address: "",
  phone: "",

  footerMessage: "TERIMA KASIH!",
  footerNote: "Simpan struk ini sebagai bukti transaksi.",

  labels: {
    orderNumber: "Nomor transaksi",
    dateTime: "Tanggal dan waktu",
    customer: "Nama pelanggan",
    customerPhone: "Nomor telepon",
    orderType: "Jenis pesanan",
    address: "Alamat pengantaran",
    paymentStatus: "Status pembayaran",
    items: "RINCIAN PESANAN",
    subtotal: "Subtotal",
    deliveryFee: "Biaya pengantaran",
    total: "TOTAL BAYAR",
    notes: "Catatan pesanan",
  },

  show: {
    storeName: true,
    subtitle: true,
    address: true,
    phone: true,
    orderNumber: true,
    dateTime: true,
    customer: true,
    customerPhone: true,
    orderType: true,
    deliveryAddress: true,
    paymentStatus: true,
    items: true,
    subtotal: true,
    deliveryFee: true,
    total: true,
    notes: true,
    footerMessage: true,
    footerNote: true,
  },
};

const RECEIPT_SETTINGS_PATH = "settings";
const RECEIPT_SETTINGS_ID = "receipt";

function normalizeReceiptSettings(
  value: Record<string, unknown>,
): ReceiptSettings {
  const defaults = DEFAULT_RECEIPT_SETTINGS;

  const labels =
    value.labels && typeof value.labels === "object"
      ? (value.labels as Record<string, unknown>)
      : {};

  const show =
    value.show && typeof value.show === "object"
      ? (value.show as Record<string, unknown>)
      : {};

  return {
    ...defaults,
    ...value,

    paperWidth:
      value.paperWidth === "80mm" ? "80mm" : "58mm",

    labels: {
      ...defaults.labels,
      ...labels,
    },

    show: {
      ...defaults.show,
      ...show,
    },
  } as ReceiptSettings;
}

export async function getReceiptSettings(
  db: Firestore,
): Promise<ReceiptSettings> {
  const settingsRef = doc(
    db,
    RECEIPT_SETTINGS_PATH,
    RECEIPT_SETTINGS_ID,
  );

  const snapshot = await getDoc(settingsRef);

  if (!snapshot.exists()) {
    return { ...DEFAULT_RECEIPT_SETTINGS };
  }

  return normalizeReceiptSettings(
    snapshot.data() as Record<string, unknown>,
  );
}

export async function saveReceiptSettings(
  db: Firestore,
  settings: ReceiptSettings,
): Promise<void> {
  const settingsRef = doc(
    db,
    RECEIPT_SETTINGS_PATH,
    RECEIPT_SETTINGS_ID,
  );

  await setDoc(
    settingsRef,
    {
      ...settings,
      updatedAt: serverTimestamp(),
    },
  );
}
