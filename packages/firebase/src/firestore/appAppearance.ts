import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Firestore,
  type Unsubscribe,
} from "firebase/firestore";

export type AppAppearance = {
  logoUrl: string;
  customerLogoScale: number;
  headerBackgroundUrl: string;
  headerBackgroundBlur: number;
  headerOverlayOpacity: number;
  androidIconUrl: string;
  adminLogoUrl: string;
  adminFaviconUrl: string;
  categoryImages: {
    makanan: string;
    minuman: string;
    cemilan: string;
    kopi: string;
  };
  specialMenuIds: string[];
  specialMenuConfigured: boolean;
  mainMenuIds: string[];
  mainMenuConfigured: boolean;
};

export const DEFAULT_APP_APPEARANCE: AppAppearance = {
  logoUrl: "",
  customerLogoScale: 72,
  headerBackgroundUrl: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1600&q=85",
  headerBackgroundBlur: 3,
  headerOverlayOpacity: 0.48,
  androidIconUrl: "",
  adminLogoUrl: "",
  adminFaviconUrl: "",
  categoryImages: {
    makanan:
      "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=700&q=85",
    minuman:
      "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=700&q=85",
    cemilan:
      "https://images.unsplash.com/photo-1621939514649-280e2aa2f9a4?auto=format&fit=crop&w=700&q=85",
    kopi:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=700&q=85",
  },
  specialMenuIds: [],
  specialMenuConfigured: false,
  mainMenuIds: [],
  mainMenuConfigured: false,
};

const APPEARANCE_REF = (db: Firestore) =>
  doc(db, "settings", "appAppearance");

function normalizeAppearance(value: Record<string, unknown>): AppAppearance {
  const defaults = DEFAULT_APP_APPEARANCE;
  const rawCategories =
    value.categoryImages && typeof value.categoryImages === "object"
      ? (value.categoryImages as Record<string, unknown>)
      : {};

  return {
    logoUrl:
      typeof value.logoUrl === "string" ? value.logoUrl : defaults.logoUrl,
    customerLogoScale:
      typeof value.customerLogoScale === "number"
        ? Math.min(100, Math.max(40, value.customerLogoScale))
        : defaults.customerLogoScale,
    headerBackgroundUrl:
      typeof value.headerBackgroundUrl === "string"
        ? value.headerBackgroundUrl
        : defaults.headerBackgroundUrl,
    headerBackgroundBlur:
      typeof value.headerBackgroundBlur === "number"
        ? Math.min(12, Math.max(0, value.headerBackgroundBlur))
        : defaults.headerBackgroundBlur,
    headerOverlayOpacity:
      typeof value.headerOverlayOpacity === "number"
        ? Math.min(0.8, Math.max(0, value.headerOverlayOpacity))
        : defaults.headerOverlayOpacity,
    androidIconUrl:
      typeof value.androidIconUrl === "string" ? value.androidIconUrl : defaults.androidIconUrl,
    adminLogoUrl:
      typeof value.adminLogoUrl === "string" ? value.adminLogoUrl : defaults.adminLogoUrl,
    adminFaviconUrl:
      typeof value.adminFaviconUrl === "string" ? value.adminFaviconUrl : defaults.adminFaviconUrl,
    categoryImages: {
      makanan:
        typeof rawCategories.makanan === "string"
          ? rawCategories.makanan
          : defaults.categoryImages.makanan,
      minuman:
        typeof rawCategories.minuman === "string"
          ? rawCategories.minuman
          : defaults.categoryImages.minuman,
      cemilan:
        typeof rawCategories.cemilan === "string"
          ? rawCategories.cemilan
          : defaults.categoryImages.cemilan,
      kopi:
        typeof rawCategories.kopi === "string"
          ? rawCategories.kopi
          : defaults.categoryImages.kopi,
    },
    specialMenuIds: Array.isArray(value.specialMenuIds)
      ? value.specialMenuIds.filter((id): id is string => typeof id === "string")
      : [],
    specialMenuConfigured: value.specialMenuConfigured === true,
    mainMenuIds: Array.isArray(value.mainMenuIds)
      ? value.mainMenuIds.filter((id): id is string => typeof id === "string").slice(0, 12)
      : [],
    mainMenuConfigured: value.mainMenuConfigured === true,
  };
}

export async function getAppAppearance(
  db: Firestore,
): Promise<AppAppearance> {
  const snapshot = await getDoc(APPEARANCE_REF(db));
  if (!snapshot.exists()) {
    return {
      ...DEFAULT_APP_APPEARANCE,
      categoryImages: { ...DEFAULT_APP_APPEARANCE.categoryImages },
    };
  }

  return normalizeAppearance(snapshot.data() as Record<string, unknown>);
}

export function subscribeAppAppearance(
  db: Firestore,
  onChange: (settings: AppAppearance) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    APPEARANCE_REF(db),
    (snapshot) => {
      if (!snapshot.exists()) {
        onChange({
          ...DEFAULT_APP_APPEARANCE,
          categoryImages: { ...DEFAULT_APP_APPEARANCE.categoryImages },
        });
        return;
      }

      onChange(
        normalizeAppearance(snapshot.data() as Record<string, unknown>),
      );
    },
    (error) => onError?.(error),
  );
}

export async function saveAppAppearance(
  db: Firestore,
  settings: AppAppearance,
): Promise<void> {
  await setDoc(APPEARANCE_REF(db), {
    ...settings,
    updatedAt: serverTimestamp(),
  });
}
