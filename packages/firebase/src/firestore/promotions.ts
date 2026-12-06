import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
  type Firestore,
  type Timestamp,
} from "firebase/firestore";

export type PromotionDiscountType = "percentage" | "fixed";
export type PromotionType = "discount" | "free_shipping";
export type FreeShippingCondition =
  | "none"
  | "specific_menu"
  | "minimum_purchase";

export type Promotion = {
  id: string;
  name: string;
  description: string;
  promotionType?: PromotionType;
  discountType: PromotionDiscountType;
  discountValue: number;
  minPurchase: number;
  freeShippingCondition?: FreeShippingCondition;
  freeShippingMenuIds?: string[];
  freeShippingMinPurchase?: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
};

export type PromotionInput = {
  name: string;
  description: string;
  promotionType: PromotionType;
  discountType: PromotionDiscountType;
  discountValue: number;
  minPurchase: number;
  freeShippingCondition: FreeShippingCondition;
  freeShippingMenuIds: string[];
  freeShippingMinPurchase: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
};

const PROMOTIONS = "promotions";

export async function getPromotions(
  db: Firestore
): Promise<Promotion[]> {
  const snapshot = await getDocs(collection(db, PROMOTIONS));

  return snapshot.docs.map((document) => {
    const data = document.data();

    return {
      id: document.id,
      ...data,
      promotionType: data.promotionType ?? "discount",
      freeShippingCondition: data.freeShippingCondition ?? "none",
      freeShippingMenuIds: data.freeShippingMenuIds ?? [],
      freeShippingMinPurchase: data.freeShippingMinPurchase ?? 0,
    } as Promotion;
  });
}

export async function createPromotion(
  db: Firestore,
  data: PromotionInput
): Promise<string> {
  const document = await addDoc(collection(db, PROMOTIONS), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return document.id;
}

export async function updatePromotion(
  db: Firestore,
  id: string,
  data: Partial<PromotionInput>
): Promise<void> {
  await updateDoc(doc(db, PROMOTIONS, id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deletePromotion(
  db: Firestore,
  id: string
): Promise<void> {
  await deleteDoc(doc(db, PROMOTIONS, id));
}