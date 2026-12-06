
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

// ========================================
// TYPES
// ========================================

export type MenuCategory = {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  sortOrder: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
};

export type MenuCategoryInput = {
  name: string;
  description: string;
  isActive: boolean;
  sortOrder: number;
};

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  imageUrl: string;
  isAvailable: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
};

export type MenuItemInput = {
  name: string;
  description: string;
  price: number;
  categoryId: string;
  imageUrl: string;
  isAvailable: boolean;
};

// ========================================
// COLLECTION REFERENCES
// ========================================

const MENU_ITEMS = "menuItems";
const MENU_CATEGORIES = "menuCategories";

// ========================================
// MENU ITEMS
// ========================================

export async function getMenuItems(
  db: Firestore
): Promise<MenuItem[]> {
  const snapshot = await getDocs(
    collection(db, MENU_ITEMS)
  );

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }) as MenuItem);
}

export async function createMenuItem(
  db: Firestore,
  data: MenuItemInput
): Promise<string> {
  const document = await addDoc(
    collection(db, MENU_ITEMS),
    {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
  );

  return document.id;
}

export async function updateMenuItem(
  db: Firestore,
  id: string,
  data: Partial<MenuItemInput>
): Promise<void> {
  await updateDoc(doc(db, MENU_ITEMS, id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteMenuItem(
  db: Firestore,
  id: string
): Promise<void> {
  await deleteDoc(doc(db, MENU_ITEMS, id));
}

// ========================================
// MENU CATEGORIES
// ========================================

export async function getMenuCategories(
  db: Firestore
): Promise<MenuCategory[]> {
  const snapshot = await getDocs(
    collection(db, MENU_CATEGORIES)
  );

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }) as MenuCategory);
}

export async function createMenuCategory(
  db: Firestore,
  data: MenuCategoryInput
): Promise<string> {
  const document = await addDoc(
    collection(db, MENU_CATEGORIES),
    {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
  );

  return document.id;
}

export async function updateMenuCategory(
  db: Firestore,
  id: string,
  data: Partial<MenuCategoryInput>
): Promise<void> {
  await updateDoc(doc(db, MENU_CATEGORIES, id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteMenuCategory(
  db: Firestore,
  id: string
): Promise<void> {
  await deleteDoc(doc(db, MENU_CATEGORIES, id));
}
