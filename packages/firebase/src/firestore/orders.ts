import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Firestore,
  type Unsubscribe,
} from "firebase/firestore";

export type OrderStatus =
  | "Menunggu"
  | "Diproses"
  | "Siap"
  | "Diantar"
  | "Selesai"
  | "Dibatalkan";

export type PaymentStatus = "Lunas" | "Belum dibayar";

export type OrderItemInput = {
  menuItemId: string;
  name: string;
  quantity: number;
  price: number;
};

export type OrderPromotionInput = {
  id: string;
  name: string;
  promotionType?: "discount" | "free_shipping";
  discountType: "percentage" | "fixed";
  discountValue: number;
  minPurchase: number;
  freeShippingCondition?: "none" | "specific_menu" | "minimum_purchase";
  freeShippingMenuIds?: string[];
  freeShippingMinPurchase?: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
};

export type CustomerOrder = {
  id: string;
  customerId: string;
  customer: string;
  initials: string;
  color: string;
  phone: string;
  type: "Delivery";
  time: string;
  date: string;
  total: number;
  subtotal: number;
  deliveryFee: number;
  discountAmount?: number;
  promotionId?: string | null;
  promotionName?: string | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  address: string;
  addressLabel: string;
  latitude: number | null;
  longitude: number | null;
  notes: string;
  items: OrderItemInput[];
  createdAt?: unknown;
  updatedAt?: unknown;
};

export type CreateCustomerOrderInput = {
  customerId: string;
  customer: string;
  phone: string;
  address: string;
  addressLabel: string;
  notes?: string;
  items: OrderItemInput[];
  deliveryFee?: number;
  promotion?: OrderPromotionInput | null;
};

const ORDERS_COLLECTION = "orders";

function validateOrder(input: CreateCustomerOrderInput): void {
  if (!input.customerId.trim()) {
    throw new Error("Akun pelanggan tidak valid. Silakan login kembali.");
  }

  if (!input.customer.trim() || !input.phone.trim()) {
    throw new Error("Nama dan nomor HP pelanggan wajib tersedia.");
  }

  if (!input.address.trim() || !input.addressLabel.trim()) {
    throw new Error("Alamat pengantaran belum lengkap. Periksa profil akun.");
  }

  if (!input.items.length) {
    throw new Error("Keranjang masih kosong.");
  }

  for (const item of input.items) {
    if (
      !item.menuItemId.trim() ||
      !item.name.trim() ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      !Number.isFinite(item.price) ||
      item.price < 0
    ) {
      throw new Error("Rincian menu pesanan tidak valid.");
    }
  }

  const deliveryFee = input.deliveryFee ?? 0;

  if (!Number.isFinite(deliveryFee) || deliveryFee < 0) {
    throw new Error("Biaya pengantaran tidak valid.");
  }

  const promotion = input.promotion;

  if (promotion) {
    const isFreeShipping = promotion.promotionType === "free_shipping";

    if (
      !promotion.id.trim() ||
      !promotion.name.trim() ||
      !Number.isFinite(promotion.discountValue) ||
      promotion.discountValue < 0 ||
      (!isFreeShipping && promotion.discountValue <= 0) ||
      !Number.isFinite(promotion.minPurchase) ||
      promotion.minPurchase < 0 ||
      (!isFreeShipping &&
        promotion.discountType !== "percentage" &&
        promotion.discountType !== "fixed") ||
      (!isFreeShipping &&
        promotion.discountType === "percentage" &&
        promotion.discountValue > 100)
    ) {
      throw new Error("Data promo tidak valid.");
    }

    if (
      isFreeShipping &&
      promotion.freeShippingCondition === "specific_menu" &&
      (!promotion.freeShippingMenuIds ||
        promotion.freeShippingMenuIds.length === 0)
    ) {
      throw new Error("Menu untuk promo gratis ongkir belum ditentukan.");
    }

    if (
      isFreeShipping &&
      promotion.freeShippingCondition === "minimum_purchase" &&
      (!Number.isFinite(promotion.freeShippingMinPurchase) ||
        (promotion.freeShippingMinPurchase ?? 0) <= 0)
    ) {
      throw new Error("Minimal pembelian promo gratis ongkir tidak valid.");
    }
  }
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export async function createCustomerOrder(
  db: Firestore,
  input: CreateCustomerOrderInput,
): Promise<string> {
  validateOrder(input);

  const items = input.items.map((item) => ({ ...item }));
  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  const promotion = input.promotion ?? null;
  const now = new Date();

  const todayKey = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  const promotionIsActive =
    promotion !== null &&
    promotion.isActive === true &&
    Boolean(promotion.startDate) &&
    Boolean(promotion.endDate) &&
    promotion.startDate <= todayKey &&
    promotion.endDate >= todayKey;

  let promotionEligible = false;
  let discountAmount = 0;
  let deliveryFee = input.deliveryFee ?? 0;

  if (promotionIsActive && promotion) {
    if (promotion.promotionType === "free_shipping") {
      const condition = promotion.freeShippingCondition ?? "none";

      if (condition === "none") {
        promotionEligible = true;
      } else if (condition === "specific_menu") {
        const selectedIds = promotion.freeShippingMenuIds ?? [];

        promotionEligible = items.some((item) =>
          selectedIds.includes(item.menuItemId)
        );
      } else if (condition === "minimum_purchase") {
        promotionEligible =
          subtotal >= (promotion.freeShippingMinPurchase ?? 0) &&
          (promotion.freeShippingMinPurchase ?? 0) > 0;
      }

      if (promotionEligible) {
        deliveryFee = 0;
      }
    } else if (subtotal >= promotion.minPurchase) {
      const calculatedDiscount =
        promotion.discountType === "percentage"
          ? Math.round(subtotal * promotion.discountValue / 100)
          : promotion.discountValue;

      discountAmount = Math.min(subtotal, calculatedDiscount);
      promotionEligible = discountAmount > 0;
    }
  }

  const appliedPromotion = promotionEligible ? promotion : null;
  const total = Math.max(0, subtotal - discountAmount) + deliveryFee;

  const payload = {
    customerId: input.customerId,
    customer: input.customer.trim(),
    initials: getInitials(input.customer),
    color: "#E8F5E9",
    phone: input.phone.trim(),
    type: "Delivery" as const,
    time: now.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    date: now.toLocaleDateString("id-ID"),
    total,
    subtotal,
    deliveryFee,
    discountAmount,
    promotionId: appliedPromotion?.id ?? null,
    promotionName: appliedPromotion?.name ?? null,
    status: "Menunggu" as const,
    paymentStatus: "Belum dibayar" as const,
    address: input.address.trim(),
    addressLabel: input.addressLabel.trim(),

    notes: (input.notes ?? "").trim(),
    items,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const orderRef = await addDoc(
    collection(db, ORDERS_COLLECTION),
    payload,
  );

  return orderRef.id;
}

export function subscribeCustomerOrders(
  db: Firestore,
  customerId: string,
  onOrders: (orders: CustomerOrder[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const ordersQuery = query(
    collection(db, ORDERS_COLLECTION),
    where("customerId", "==", customerId),
  );

  return onSnapshot(
    ordersQuery,
    (snapshot) => {
      const orders = snapshot.docs.map((document) => ({
        ...document.data(),
        id: document.id,
      })) as CustomerOrder[];

      orders.sort((a, b) => {
        const timeA =
          typeof (a.createdAt as { toMillis?: () => number })?.toMillis === "function"
            ? (a.createdAt as { toMillis: () => number }).toMillis()
            : 0;
        const timeB =
          typeof (b.createdAt as { toMillis?: () => number })?.toMillis === "function"
            ? (b.createdAt as { toMillis: () => number }).toMillis()
            : 0;

        return timeB - timeA;
      });

      onOrders(orders);
    },
    (error) => onError?.(error),
  );
}

export function subscribeAllOrders(
  db: Firestore,
  onOrders: (orders: CustomerOrder[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, ORDERS_COLLECTION),
    (snapshot) => {
      const orders = snapshot.docs.map((document) => ({
        ...document.data(),
        id: document.id,
      })) as CustomerOrder[];

      orders.sort((a, b) => {
        const timeA =
          typeof (a.createdAt as { toMillis?: () => number })?.toMillis === "function"
            ? (a.createdAt as { toMillis: () => number }).toMillis()
            : 0;
        const timeB =
          typeof (b.createdAt as { toMillis?: () => number })?.toMillis === "function"
            ? (b.createdAt as { toMillis: () => number }).toMillis()
            : 0;

        return timeB - timeA;
      });

      onOrders(orders);
    },
    (error) => onError?.(error),
  );
}

export async function updateCustomerOrderStatus(
  db: Firestore,
  orderId: string,
  status: OrderStatus,
): Promise<void> {
  if (!orderId.trim()) {
    throw new Error("ID pesanan tidak valid.");
  }

  await updateDoc(doc(db, ORDERS_COLLECTION, orderId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function updateCustomerOrderPaymentStatus(
  db: Firestore,
  orderId: string,
  paymentStatus: PaymentStatus,
): Promise<void> {
  if (!orderId.trim()) {
    throw new Error("ID pesanan tidak valid.");
  }

  if (
    paymentStatus !== "Lunas" &&
    paymentStatus !== "Belum dibayar"
  ) {
    throw new Error("Status pembayaran tidak valid.");
  }

  await updateDoc(doc(db, ORDERS_COLLECTION, orderId), {
    paymentStatus,
    updatedAt: serverTimestamp(),
  });
}
