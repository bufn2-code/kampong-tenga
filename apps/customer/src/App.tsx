import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "./lib/firebase";
import {
  DEFAULT_APP_APPEARANCE,
  subscribeAppAppearance,
  type AppAppearance,
  type Promotion,
} from "@kampong-tenga/firebase";
import { signInWithGoogle } from "@kampong-tenga/firebase";
import CustomerAccount from "./components/CustomerAccount";
import CustomerAuthGate from "./components/CustomerAuthGate";
import CheckoutPage from "./components/CheckoutPage";
import CustomerOrders from "./components/CustomerOrders";
import "./App.css";

type MenuCategory = {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  sortOrder: number;
};

type MenuItem = {
  id: string;
  name: string;
  description?: string;
  price: number;
  categoryId: string;
  imageUrl?: string;
  isAvailable: boolean;
  isFeatured?: boolean;
  rating?: number;
};

type CartItem = { item: MenuItem; quantity: number };
type Page = "home" | "orders" | "cart" | "account" | "promo" | "checkout";

function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  const paths: Record<string, ReactNode> = {
    home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-6h6v6"/></>,
    orders: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></>,
    cart: <><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.5L22 8H6"/><circle cx="10" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    utensils: <><path d="M7 3v7M4 3v4a3 3 0 0 0 6 0V3M7 10v11M16 3v18M16 3c3 2 4 5 4 8h-4"/></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    glass: <><path d="M7 3h10l-1 18H8L7 3Z"/><path d="M7.5 13h9M10 7h4"/></>,
    cookie: <><path d="M20.5 13A8.5 8.5 0 0 1 11 3.5 8.5 8.5 0 1 0 20.5 13Z"/><circle cx="14" cy="9" r="1"/><circle cx="10" cy="14" r="1"/><circle cx="15" cy="17" r="1"/></>,
    coffee: <><path d="M4 8h13v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8Z"/><path d="M17 10h1a3 3 0 1 1 0 6h-2M8 3v2M12 3v2M16 3v2"/></>,
    tag: <><path d="M20 13 13 20 3 10V3h7l10 10Z"/><circle cx="7.5" cy="7.5" r="1"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    scooter: <><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 18h5l2-6h-4l-2-4H6M15.5 12H19l1 3"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    star: <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
    heartFilled: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" fill="currentColor"/>,
  };
  return <svg {...common}>{paths[name] ?? paths.home}</svg>;
}

function Brand({ compact = false, logoUrl = "", logoScale = 72 }: { compact?: boolean; logoUrl?: string; logoScale?: number }) {
  return (
    <a className={`brand ${compact ? "brand-compact" : ""}`} href="#beranda" aria-label="Kampong Tenga">
      <img
        className="brand-logo"
        src={logoUrl || "/logo-kampong-tenga.png"}
        alt=""
        style={{ width: `${43 * logoScale / 72}px`, height: `${39 * logoScale / 72}px`, maxWidth: "58px", maxHeight: "54px" }}
        onLoad={(event) => event.currentTarget.classList.add("is-loaded")}
        onError={(event) => { event.currentTarget.style.display = "none"; }}
      />
      <svg className="brand-symbol" viewBox="0 0 54 48" aria-hidden="true">
        <path d="M7 23 27 6l20 17v20H7Z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M21 43V28h12v15M24 34h6M27 6v-4M4 14C8 7 13 8 16 10c-1 6-5 9-12 8M39 9c5-5 10-3 12 0-2 6-7 8-12 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
        <path d="M10 7c-1-4 2-6 5-6 1 4-1 7-5 8M43 21c4-3 7-1 8 2-3 3-6 3-9 1" fill="currentColor"/>
      </svg>
      <span>Kampong Tenga</span>
    </a>
  );
}

function App() {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [appearance, setAppearance] = useState<AppAppearance>(
    DEFAULT_APP_APPEARANCE,
  );
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<Record<string, number>>(() => {
    try {
      const savedCart = window.localStorage.getItem("kampong-tenga-cart");
      if (!savedCart) return {};

      const parsed: unknown = JSON.parse(savedCart);

      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return {};
      }

      return Object.fromEntries(
        Object.entries(parsed).filter(
          ([id, quantity]) =>
            id.length > 0 &&
            typeof quantity === "number" &&
            Number.isSafeInteger(quantity) &&
            quantity > 0
        )
      ) as Record<string, number>;
    } catch {
      return {};
    }
  });
  const [cartOpen, setCartOpen] = useState(false);

  // Simpan keranjang secara lokal agar tetap tersedia setelah aplikasi ditutup.
  useEffect(() => {
    try {
      window.localStorage.setItem(
        "kampong-tenga-cart",
        JSON.stringify(cart)
      );
    } catch (error) {
      console.warn("Gagal menyimpan keranjang:", error);
    }
  }, [cart]);
  const [activePage, setActivePage] = useState<Page>("home");
  const [backMessage, setBackMessage] = useState("");
  const backPressTimer = useRef<number | null>(null);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [promotionError, setPromotionError] = useState("");

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [favoritePending, setFavoritePending] = useState<string[]>([]);
  const [favoriteError, setFavoriteError] = useState("");
  // Tombol Back Android: tutup panel/navigasi dahulu, lalu tekan dua kali untuk keluar.
  useEffect(() => {
    let active = true;
    let listener: { remove: () => Promise<void> } | undefined;

    void CapacitorApp.addListener("backButton", () => {
      if (cartOpen) {
        setCartOpen(false);
        return;
      }

      if (activePage !== "home") {
        setActivePage("home");
        setSearchQuery("");
        return;
      }

      if (searchQuery.trim()) {
        setSearchQuery("");
        return;
      }

      if (backPressTimer.current !== null) {
        window.clearTimeout(backPressTimer.current);
        backPressTimer.current = null;
        setBackMessage("");
        void CapacitorApp.exitApp();
        return;
      }

      setBackMessage("Tekan kembali sekali lagi untuk keluar");

      backPressTimer.current = window.setTimeout(() => {
        backPressTimer.current = null;
        setBackMessage("");
      }, 2000);
    }).then((handle) => {
      if (active) {
        listener = handle;
      } else {
        void handle.remove();
      }
    });

    return () => {
      active = false;
      if (listener) void listener.remove();
    };
  }, [activePage, cartOpen, searchQuery]);

  useEffect(() => {
    return () => {
      if (backPressTimer.current !== null) {
        window.clearTimeout(backPressTimer.current);
      }
    };
  }, []);

    useEffect(() => {
    return subscribeAppAppearance(
      db,
      setAppearance,
      (error) => {
        console.error("Gagal memantau tampilan aplikasi:", error);
      },
    );
  }, []);

  useEffect(() => {
    let menuLoaded = false;
    let categoriesLoaded = false;

    setLoading(true);
    setLoadError("");

    const menuQuery = query(
      collection(db, "menuItems"),
      where("isAvailable", "==", true)
    );

    const categoryQuery = query(
      collection(db, "menuCategories"),
      where("isActive", "==", true)
    );

    const finishInitialLoad = () => {
      if (menuLoaded && categoriesLoaded) {
        setLoading(false);
      }
    };

    const unsubscribeMenu = onSnapshot(
      menuQuery,
      (snapshot) => {
        const loadedMenu: MenuItem[] = snapshot.docs.map((document) => ({
          ...(document.data() as Omit<MenuItem, "id">),
          id: document.id,
        }));

        setMenuItems(loadedMenu);
        menuLoaded = true;
        finishInitialLoad();
      },
      (error) => {
        console.error("Gagal memantau perubahan menu:", error);
        setLoadError("Menu belum dapat dimuat. Periksa koneksi internet dan coba lagi.");
        setLoading(false);
      }
    );

    const unsubscribeCategories = onSnapshot(
      categoryQuery,
      (snapshot) => {
        const loadedCategories: MenuCategory[] = snapshot.docs.map((document) => ({
          ...(document.data() as Omit<MenuCategory, "id">),
          id: document.id,
        }));

        setCategories(
          loadedCategories.sort(
            (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)
          )
        );

        categoriesLoaded = true;
        finishInitialLoad();
      },
      (error) => {
        console.error("Gagal memantau perubahan kategori:", error);
        setLoadError("Kategori belum dapat dimuat. Periksa koneksi internet dan coba lagi.");
        setLoading(false);
      }
    );

    return () => {
      unsubscribeMenu();
      unsubscribeCategories();
    };
  }, []);



  // Pantau promo dari Firestore secara realtime.
  useEffect(() => {
    setPromotionError("");

    return onSnapshot(
      collection(db, "promotions"),
      (snapshot) => {
        const loadedPromotions: Promotion[] = snapshot.docs.map((document) => ({
          ...(document.data() as Omit<Promotion, "id">),
          id: document.id,
        }));

        setPromotions(loadedPromotions);
      },
      (error) => {
        console.error("Gagal memantau promo:", error);
        setPromotionError("Promo belum dapat dimuat. Periksa koneksi internet atau izin akses.");
      }
    );
  }, []);
  

  // Pantau status login Google pelanggan.
  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
  }, []);

  // Sinkronisasi daftar favorit secara realtime dari Firestore.
  useEffect(() => {
    setFavoriteError("");

    if (!currentUser) {
      setFavoriteIds([]);
      return;
    }

    const favoritesRef = collection(
      db,
      "customers",
      currentUser.uid,
      "favorites"
    );

    return onSnapshot(
      favoritesRef,
      (snapshot) => {
        setFavoriteIds(snapshot.docs.map((favorite) => favorite.id));
      },
      (error) => {
        console.error("Gagal memuat favorit:", error);
        setFavoriteError("Daftar favorit belum dapat dimuat. Periksa koneksi internet.");
      }
    );
  }, [currentUser]);

  const activePromotions = useMemo(() => {
    const now = new Date();
    const todayKey = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");

    return promotions
      .filter((promotion) =>
        promotion.isActive === true &&
        Boolean(promotion.startDate) &&
        Boolean(promotion.endDate) &&
        promotion.startDate <= todayKey &&
        promotion.endDate >= todayKey
      )
      .sort((a, b) => a.endDate.localeCompare(b.endDate));
  }, [promotions]);
  const featuredMenu = useMemo(() => {
    if (appearance.specialMenuConfigured) {
      return appearance.specialMenuIds
        .map((id) => menuItems.find((item) => item.id === id))
        .filter((item): item is MenuItem => Boolean(item));
    }
    return menuItems.filter((item) => item.isFeatured === true).slice(0, 4);
  }, [appearance.specialMenuConfigured, appearance.specialMenuIds, menuItems]);

  // Menu Favorit hanya berisi menu yang disimpan oleh pelanggan.
  const favoriteMenu = useMemo(
    () => menuItems.filter((item) => favoriteIds.includes(item.id)),
    [menuItems, favoriteIds]
  );

  const [carouselIndex, setCarouselIndex] = useState(0);
  const carouselTouchStartX = useRef<number | null>(null);

  const filteredMenu = useMemo(() => {
    const keyword = searchQuery.trim().toLocaleLowerCase("id-ID");

    const virtualCategory = activeCategory.startsWith("virtual:")
      ? activeCategory.replace("virtual:", "")
      : "";

    const categoryPatterns: Record<string, RegExp> = {
      Makanan: /makanan utama|makanan|utama|main food|main course/i,
      Minuman: /minuman|minum|drink|beverage/i,
      Cemilan: /snack|cemilan|jajanan|makanan ringan/i,
      Kopi: /kopi|coffee/i,
    };

    const selectedCategory = categories.find(
      (category) => category.id === activeCategory
    );

    return menuItems.filter((item) => {
      const searchableText =
        `${item.name} ${item.description || ""}`.toLocaleLowerCase("id-ID");

      let matchesCategory = activeCategory === "Semua";

      if (!matchesCategory && selectedCategory) {
        matchesCategory = item.categoryId === selectedCategory.id;
      } else if (!matchesCategory && virtualCategory) {
        const pattern = categoryPatterns[virtualCategory];
        const itemCategory = categories.find(
          (category) => category.id === item.categoryId
        );

        matchesCategory = Boolean(
          pattern &&
          (pattern.test(searchableText) ||
            pattern.test(itemCategory?.name || ""))
        );
      }

      const matchesSearch =
        !keyword || searchableText.includes(keyword);

      return matchesCategory && matchesSearch;
    });
  }, [menuItems, categories, searchQuery, activeCategory]);

  const homeMainMenu = useMemo(() => {
    function getCategoryKey(item: MenuItem): string | null {
      const categoryName = categories
        .find((category) => category.id === item.categoryId)?.name || "";
      const value = `${categoryName} ${item.name} ${item.description || ""}`
        .toLocaleLowerCase("id-ID");

      if (/cemilan|snack|jajanan|makanan ringan/.test(value)) return "cemilan";
      if (/minuman|minum|drink|beverage/.test(value)) return "minuman";
      if (/kopi|coffee/.test(value)) return "kopi";
      if (/makanan|food|main course|makanan utama/.test(value)) return "makanan";

      return null;
    }

    let candidates: MenuItem[];

    if (appearance.mainMenuConfigured) {
      candidates = appearance.mainMenuIds
        .slice(0, 12)
        .map((id) => menuItems.find((item) => item.id === id))
        .filter((item): item is MenuItem => Boolean(item));
    } else {
      candidates = [];

      for (const categoryKey of ["makanan", "minuman", "cemilan", "kopi"]) {
        candidates.push(
          ...menuItems
            .filter((item) => getCategoryKey(item) === categoryKey)
            .slice(0, 3),
        );
      }
    }

    const counts: Record<string, number> = {};
    const result: MenuItem[] = [];

    for (const item of candidates) {
      const key = getCategoryKey(item);
      if (!key || (counts[key] || 0) >= 3 || result.length >= 12) continue;

      counts[key] = (counts[key] || 0) + 1;
      result.push(item);
    }

    return result;
  }, [
    appearance.mainMenuConfigured,
    appearance.mainMenuIds,
    menuItems,
    categories,
  ]);

  const displayedHomeMenu =
    activeCategory === "Semua" && !searchQuery.trim()
      ? homeMainMenu
      : filteredMenu;


  useEffect(() => {
    if (carouselIndex >= featuredMenu.length) {
      setCarouselIndex(0);
    }
  }, [carouselIndex, featuredMenu.length]);

  async function toggleFavorite(item: MenuItem) {
    if (favoritePending.includes(item.id)) return;

    setFavoritePending((current) => [...current, item.id]);
    setFavoriteError("");

    try {
      // Jika belum login, gunakan Google Sign-In yang sudah tersedia.
      const user = auth.currentUser ?? (await signInWithGoogle(auth)).user;

      if (!user) {
        throw new Error("Login Google belum berhasil.");
      }

      const favoriteRef = doc(
        db,
        "customers",
        user.uid,
        "favorites",
        item.id
      );

      // Baca dokumen agar tindakan pertama setelah login tetap akurat.
      const existingFavorite = await getDoc(favoriteRef);

      if (existingFavorite.exists()) {
        await deleteDoc(favoriteRef);
      } else {
        await setDoc(favoriteRef, {
          menuItemId: item.id,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      console.error("Gagal mengubah favorit:", error);
      setFavoriteError(
        "Favorit belum berhasil diperbarui. Silakan coba lagi."
      );
    } finally {
      setFavoritePending((current) =>
        current.filter((id) => id !== item.id)
      );
    }
  }
  const cartItems = useMemo<CartItem[]>(() => Object.entries(cart).flatMap(([id, quantity]) => {
    const item = menuItems.find((menuItem) => menuItem.id === id);
    return !item || quantity <= 0 ? [] : [{ item, quantity }];
  }), [cart, menuItems]);
  const cartCount = cartItems.reduce((total, entry) => total + entry.quantity, 0);
  const cartTotal = cartItems.reduce((total, entry) => total + entry.item.price * entry.quantity, 0);
  const formatRupiah = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value || 0);
  // Foto sementara dari Unsplash untuk tahap penyempurnaan tampilan.
  const imageLibrary = {
    hero: "https://images.unsplash.com/photo-1751076605132-b4172bb8c6a4?auto=format&fit=crop&w=1800&q=85",
    ayam: "https://images.unsplash.com/photo-1696340034876-6245523babfa?auto=format&fit=crop&w=900&q=85",
    nasi: "https://images.unsplash.com/photo-1542095496-1ee6599fe563?auto=format&fit=crop&w=900&q=85",
    snack: "https://images.unsplash.com/photo-1633796967868-0f4be3105d41?auto=format&fit=crop&w=900&q=85",
    drink: "https://images.unsplash.com/photo-1577791463300-c2203c56f322?auto=format&fit=crop&w=900&q=85",
    noodle: "https://images.unsplash.com/photo-1542095496-1ee6599fe563?auto=format&fit=crop&w=900&q=85",
  };
  const fallbackFoodImage = (item: MenuItem, index = 0) => {
    const text = `${item.name} ${item.description || ""}`.toLowerCase();
    if (/mie|mi |noodle|bakmi/.test(text)) return imageLibrary.noodle;
    if (/teh|es |jus|minum|kopi|drink/.test(text)) return imageLibrary.drink;
    if (/snack|tahu|tempe|pisang|cemilan|jajanan|gorengan/.test(text)) return imageLibrary.snack;
    if (/ayam|geprek|penyet|bakar/.test(text)) return imageLibrary.ayam;
    if (/nasi|rice/.test(text)) return imageLibrary.nasi;
    return index % 2 === 0 ? imageLibrary.nasi : imageLibrary.ayam;
  };
  function addToCart(item: MenuItem) {
    setCart((current) => ({ ...current, [item.id]: (current[item.id] || 0) + 1 }));
  }
  function changeQuantity(itemId: string, amount: number) {
    setCart((current) => {
      const nextQuantity = (current[itemId] || 0) + amount;
      const updated = { ...current };
      if (nextQuantity <= 0) delete updated[itemId]; else updated[itemId] = nextQuantity;
      return updated;
    });
  }
  function openPage(page: Page) {
    if (page === "cart") {
      setActivePage("home");
      setCartOpen(true);
      return;
    }

    // Tutup popup keranjang setiap berpindah halaman.
    setCartOpen(false);
    setActivePage(page);

    if (page === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }
  function selectCategory(label: string) {
    if (label === "Semua") {
      setActiveCategory("Semua");
    } else if (label === "Kopi") {
      setActiveCategory("virtual:Kopi");
    } else {
      const patterns: Record<string, RegExp> = {
        Makanan: /makanan utama|makanan|utama|main food|main course/i,
        Minuman: /minuman|minum|drink|beverage/i,
        Cemilan: /snack|cemilan|jajanan|makanan ringan/i,
      };

      const category = categories.find((entry) =>
        patterns[label]?.test(entry.name)
      );

      setActiveCategory(category?.id || `virtual:${label}`);
    }

    setActivePage("home");
    document.getElementById("all-menu")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function isCategorySelected(label: string) {
    if (label === "Semua") return activeCategory === "Semua";
    if (label === "Kopi") return activeCategory === "virtual:Kopi";

    const patterns: Record<string, RegExp> = {
      Makanan: /makanan utama|makanan|utama|main food|main course/i,
      Minuman: /minuman|minum|drink|beverage/i,
      Cemilan: /snack|cemilan|jajanan|makanan ringan/i,
    };

    const category = categories.find((entry) =>
      patterns[label]?.test(entry.name)
    );

    return category
      ? activeCategory === category.id
      : activeCategory === `virtual:${label}`;
  }

  const navItems: { page: Page; label: string; icon: string }[] = [
    { page: "home", label: "Beranda", icon: "home" },
    { page: "orders", label: "Pesanan", icon: "orders" },
    { page: "cart", label: "Keranjang", icon: "cart" },
    { page: "account", label: "Akun", icon: "user" },
  ];

  return (
    <div className="customer-app">
      <aside className="tablet-sidebar">
        <Brand logoUrl={appearance.logoUrl} logoScale={appearance.customerLogoScale} />
        <nav className="sidebar-nav" aria-label="Navigasi aplikasi">
          {navItems.map((item) => (
            <button key={item.page} className={activePage === item.page || (item.page === "cart" && cartOpen) ? "sidebar-link active" : "sidebar-link"} onClick={() => openPage(item.page)} type="button">
              <Icon name={item.icon} size={22} /><span>{item.label}</span>
              {item.page === "cart" && cartCount > 0 && <small className="nav-badge">{cartCount}</small>}
            </button>
          ))}
          <button className={activePage === "promo" ? "sidebar-link active" : "sidebar-link"} onClick={() => openPage("promo")} type="button"><Icon name="tag"/><span>Promo</span></button>
        </nav>
        <div className="sidebar-delivery-card">
          <span className="delivery-illustration"><Icon name="scooter" size={48}/></span>
          <strong>Pesan Antar</strong>
          <small>Diantar ke alamatmu</small>
          <span className="delivery-arrow"><Icon name="arrow" size={17}/></span>
        </div>
      </aside>

      <div className="app-main-shell">
        <header
          className="mobile-header"
          aria-label="Kampong Tenga"
          style={{
            "--kt-header-image": `url("${appearance.headerBackgroundUrl || DEFAULT_APP_APPEARANCE.headerBackgroundUrl}")`,
            "--kt-header-blur": `${appearance.headerBackgroundBlur}px`,
            "--kt-header-overlay": String(appearance.headerOverlayOpacity),
          } as CSSProperties}
        >
          <div className="compact-header-logo">
            {appearance.logoUrl ? (
              <img
                src={appearance.logoUrl}
                alt="Kampong Tenga"
                style={{
                  width: `${120 * appearance.customerLogoScale / 100}px`,
                  height: `${120 * appearance.customerLogoScale / 100}px`,
                  maxWidth: "120px",
                  maxHeight: "120px",
                  objectFit: "contain",
                }}
              />
            ) : (
              <Icon name="utensils" size={34}/>
            )}
          </div>
        </header>

        {activePage === "home" && (
          <section className="custom-search-section" aria-label="Pencarian menu">
            <div className="custom-search-box">
              <Icon name="search" size={21}/>
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Cari menu favorit..."
                aria-label="Cari menu"
                autoComplete="off"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="custom-search-clear"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus pencarian"
                >
                  <Icon name="close" size={18}/>
                </button>
              )}
            </div>
          </section>
        )}

        {activePage === "home" && !searchQuery.trim() && featuredMenu.length > 0 && (
          <section
            className="special-carousel"
            aria-label="Menu spesial Kampong Tenga"
            onTouchStart={(event) => {
              carouselTouchStartX.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              const startX = carouselTouchStartX.current;
              const endX = event.changedTouches[0]?.clientX;
              carouselTouchStartX.current = null;

              if (startX === null || endX === undefined) return;

              const distance = startX - endX;
              if (Math.abs(distance) < 45) return;

              setCarouselIndex((current) =>
                distance > 0
                  ? (current + 1) % featuredMenu.length
                  : (current - 1 + featuredMenu.length) % featuredMenu.length
              );
            }}
            onTouchCancel={() => {
              carouselTouchStartX.current = null;
            }}
          >
            {(() => {
              const item = featuredMenu[carouselIndex] || featuredMenu[0];
              return (
                <div className="special-carousel-slide" key={item.id}>
                  <img
                    className="special-carousel-image"
                    src={item.imageUrl || fallbackFoodImage(item, 0)}
                    alt={item.name}
                    onError={(event) => {
                      event.currentTarget.src = fallbackFoodImage(item, 0);
                    }}
                  />
                  <div className="special-carousel-shade"/>
                  <div className="special-carousel-copy">
                    <span className="special-carousel-eyebrow">MENU SPESIAL KAMPONG TENGA</span>
                    <h2>{item.name}</h2>
                    <strong>{formatRupiah(item.price)}</strong>
                    <button type="button" onClick={() => addToCart(item)}>
                      Tambah ke Keranjang <Icon name="arrow" size={16}/>
                    </button>
                  </div>
                </div>
              );
            })()}

            {featuredMenu.length > 1 && (
              <>
                <div className="special-carousel-dots">
                  {featuredMenu.map((item, index) => (
                    <button
                      type="button"
                      key={item.id}
                      className={index === carouselIndex ? "active" : ""}
                      aria-label={`Tampilkan ${item.name}`}
                      onClick={() => setCarouselIndex(index)}
                    />
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {activePage === "home" && !searchQuery.trim() && activePromotions.length > 0 && (
          <section className="promo-home-section" aria-labelledby="promo-home-title">
            <div className="section-heading">
              <div>
                <h2 id="promo-home-title">Promo Spesial</h2>
                <span>Penawaran yang sedang berlaku</span>
              </div>
              <button type="button" onClick={() => openPage("promo")}>
                Lihat Semua <Icon name="chevron" size={17}/>
              </button>
            </div>

            <div className="promo-home-grid">
              {activePromotions.slice(0, 3).map((promotion) => (
                <article className="customer-promo-card" key={promotion.id}>
                  <div className="customer-promo-discount">
                    <Icon name="tag" size={22}/>
                    <strong>
                      {promotion.discountType === "percentage"
                        ? `${promotion.discountValue}%`
                        : formatRupiah(promotion.discountValue)}
                    </strong>
                    <span>DISKON</span>
                  </div>
                  <div className="customer-promo-info">
                    <h3>{promotion.name}</h3>
                    {promotion.description && <p>{promotion.description}</p>}
                    <strong className="customer-promo-minimum">
                      Min. belanja {formatRupiah(promotion.minPurchase)}
                    </strong>
                    <span className="customer-promo-period">
                      Berlaku {promotion.startDate} â€“ {promotion.endDate}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
        <main className="home-content">

          {activePage === "home" && !searchQuery.trim() && <>
            <section className="category-section" aria-labelledby="category-title">
              <div className="section-heading"><h2 id="category-title">Kategori</h2><button type="button" onClick={() => selectCategory("Semua")}>Lihat Semua <Icon name="chevron" size={17}/></button></div>
              <div className="category-grid">
                <button
                  type="button"
                  className={`category-card category-all ${isCategorySelected("Semua") ? "selected" : ""}`}
                  onClick={() => selectCategory("Semua")}
                >
                  <span className="category-icon-circle"><Icon name="grid" size={29}/></span>
                  <strong>Semua</strong>
                </button>

                <button
                  type="button"
                  className={`category-card category-photo-card ${isCategorySelected("Makanan") ? "selected" : ""}`}
                  onClick={() => selectCategory("Makanan")}
                >
                  <img className="category-photo" src={appearance.categoryImages.makanan} alt="" loading="lazy"/>
                  <strong>Makanan</strong>
                </button>

                <button
                  type="button"
                  className={`category-card category-photo-card ${isCategorySelected("Minuman") ? "selected" : ""}`}
                  onClick={() => selectCategory("Minuman")}
                >
                  <img className="category-photo" src={appearance.categoryImages.minuman} alt="" loading="lazy"/>
                  <strong>Minuman</strong>
                </button>

                <button
                  type="button"
                  className={`category-card category-photo-card ${isCategorySelected("Cemilan") ? "selected" : ""}`}
                  onClick={() => selectCategory("Cemilan")}
                >
                  <img className="category-photo" src={appearance.categoryImages.cemilan} alt="" loading="lazy"/>
                  <strong>Cemilan</strong>
                </button>

                <button
                  type="button"
                  className={`category-card category-photo-card ${isCategorySelected("Kopi") ? "selected" : ""}`}
                  onClick={() => selectCategory("Kopi")}
                >
                  <img className="category-photo" src={appearance.categoryImages.kopi} alt="" loading="lazy"/>
                  <strong>Kopi</strong>
                </button>
              </div>
            </section>

            <section className="favorite-section" id="menu">
              <div className="section-heading"><h2>Menu Favorit</h2><button type="button" onClick={() => { setActiveCategory("Semua"); document.getElementById("all-menu")?.scrollIntoView({ behavior: "smooth" }); }}>Lihat Semua <Icon name="chevron" size={17}/></button></div>
              {favoriteError && <div className="favorite-error" role="alert">{favoriteError}</div>}
              {loading ? <div className="favorite-grid">{Array.from({ length: 4 }).map((_, index) => <div className="food-card skeleton-card" key={index}><div className="skeleton-photo"/><div className="skeleton-text"/></div>)}</div> : favoriteMenu.length ? <div className="favorite-grid">
                {favoriteMenu.map((item, index) => <article className="food-card" key={item.id}>
  <div className="food-photo">
    <img
      src={item.imageUrl || fallbackFoodImage(item, index)}
      alt={item.name}
      loading="lazy"
      onError={(event) => {
        event.currentTarget.src = fallbackFoodImage(item, index);
      }}
    />
    <button
      type="button"
      className={`favorite-toggle ${favoriteIds.includes(item.id) ? "is-favorite" : ""}`}
      onClick={() => void toggleFavorite(item)}
      disabled={favoritePending.includes(item.id)}
      aria-label={favoriteIds.includes(item.id) ? `Hapus ${item.name} dari favorit` : `Simpan ${item.name} ke favorit`}
      aria-pressed={favoriteIds.includes(item.id)}
      title={favoriteIds.includes(item.id) ? "Hapus dari favorit" : "Simpan ke favorit"}
    >
      <Icon name={favoriteIds.includes(item.id) ? "heartFilled" : "heart"} size={19}/>
    </button>
  </div>
  <div className="food-card-info">
    <h3>{item.name}</h3>
    <div className="food-card-bottom">
      <strong>{formatRupiah(item.price)}</strong>
      <button
        type="button"
        className="quick-add"
        onClick={() => addToCart(item)}
        aria-label={`Tambah ${item.name}`}
      >
        <Icon name="plus" size={20}/>
      </button>
    </div>
  </div>
</article>)}
              </div> : currentUser ? (
                <div className="empty-inline">
                  Tekan ikon hati pada menu untuk menyimpannya di sini.
                </div>
              ) : (
                <div className="empty-inline favorite-login-prompt">
                  <Icon name="heart" size={25}/>
                  <span>Login untuk menyimpan menu favorit</span>
                </div>
              )}
            </section>

            <section className="all-menu-section" id="all-menu">
              <div className="section-heading">
                <h2>{activeCategory === "Semua" ? "Semua Menu" : activeCategory.startsWith("virtual:") ? activeCategory.replace("virtual:", "") : categories.find((category) => category.id === activeCategory)?.name || "Menu"}</h2>
                <span>{displayedHomeMenu.length} menu</span>
              </div>

              {loadError && (
                <div className="menu-error" role="alert">
                  {loadError} <button type="button" onClick={() => window.location.reload()}>Coba lagi</button>
                </div>
              )}

              {!loading && !loadError && displayedHomeMenu.length > 0 && (
                <div className="all-menu-grid">
                  {displayedHomeMenu.map((item, index) => (
                    <article className="food-card" key={item.id}>
  <div className="food-photo">
    <img
      src={item.imageUrl || fallbackFoodImage(item, index)}
      alt={item.name}
      loading="lazy"
      onError={(event) => {
        event.currentTarget.src = fallbackFoodImage(item, index);
      }}
    />
    <button
      type="button"
      className={`favorite-toggle ${favoriteIds.includes(item.id) ? "is-favorite" : ""}`}
      onClick={() => void toggleFavorite(item)}
      disabled={favoritePending.includes(item.id)}
      aria-label={favoriteIds.includes(item.id) ? `Hapus ${item.name} dari favorit` : `Simpan ${item.name} ke favorit`}
      aria-pressed={favoriteIds.includes(item.id)}
      title={favoriteIds.includes(item.id) ? "Hapus dari favorit" : "Simpan ke favorit"}
    >
      <Icon name={favoriteIds.includes(item.id) ? "heartFilled" : "heart"} size={19}/>
    </button>
  </div>
  <div className="food-card-info">
    <h3>{item.name}</h3>
    <div className="food-card-bottom">
      <strong>{formatRupiah(item.price)}</strong>
      <button
        type="button"
        className="quick-add"
        onClick={() => addToCart(item)}
        aria-label={`Tambah ${item.name}`}
      >
        <Icon name="plus" size={20}/>
      </button>
    </div>
  </div>
</article>
                  ))}
                </div>
              )}

              {!loading && !loadError && displayedHomeMenu.length === 0 && (
                <div className="empty-inline">
                  Belum ada menu dalam kategori ini.
                </div>
              )}
            </section>
          </>}
          {activePage === "home" && searchQuery.trim() && (
            <section className="live-search-results" aria-live="polite">
              <div className="section-heading">
                <div>
                  <h2>Hasil Pencarian</h2>
                  <span className="search-result-keyword">"{searchQuery.trim()}"</span>
                </div>
                <span>{filteredMenu.length} menu</span>
              </div>

              {loading ? (
                <div className="search-empty-state">Memuat menu...</div>
              ) : loadError ? (
                <div className="search-empty-state">{loadError}</div>
              ) : filteredMenu.length > 0 ? (
                <div className="all-menu-grid">
                  {filteredMenu.map((item, index) => (
                    <article className="food-card" key={item.id}>
  <div className="food-photo">
    <img
      src={item.imageUrl || fallbackFoodImage(item, index)}
      alt={item.name}
      loading="lazy"
      onError={(event) => {
        event.currentTarget.src = fallbackFoodImage(item, index);
      }}
    />
    <button
      type="button"
      className={`favorite-toggle ${favoriteIds.includes(item.id) ? "is-favorite" : ""}`}
      onClick={() => void toggleFavorite(item)}
      disabled={favoritePending.includes(item.id)}
      aria-label={favoriteIds.includes(item.id) ? `Hapus ${item.name} dari favorit` : `Simpan ${item.name} ke favorit`}
      aria-pressed={favoriteIds.includes(item.id)}
      title={favoriteIds.includes(item.id) ? "Hapus dari favorit" : "Simpan ke favorit"}
    >
      <Icon name={favoriteIds.includes(item.id) ? "heartFilled" : "heart"} size={19}/>
    </button>
  </div>
  <div className="food-card-info">
    <h3>{item.name}</h3>
    <div className="food-card-bottom">
      <strong>{formatRupiah(item.price)}</strong>
      <button
        type="button"
        className="quick-add"
        onClick={() => addToCart(item)}
        aria-label={`Tambah ${item.name}`}
      >
        <Icon name="plus" size={20}/>
      </button>
    </div>
  </div>
</article>
                  ))}
                </div>
              ) : (
                <div className="search-empty-state">
                  <span className="search-empty-icon"><Icon name="search" size={27}/></span>
                  <strong>Menu tidak ditemukan</strong>
                  <p>Coba kata kunci lain atau periksa kembali ejaan menu.</p>
                  <button type="button" onClick={() => setSearchQuery("")}>
                    Lihat semua menu
                  </button>
                </div>
              )}
            </section>
          )}
          {activePage === "orders" && (
            <CustomerAuthGate>
              <CustomerOrders />
            </CustomerAuthGate>
          )}
          {activePage === "checkout" && (
            <CustomerAuthGate>
              <CheckoutPage
                items={cartItems}
                promotions={activePromotions}
                onBack={() => {
                  setActivePage("home");
                  setCartOpen(true);
                }}
                onOrderCreated={() => {
                  setCart({});
                  setCartOpen(false);
                  setActivePage("orders");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </CustomerAuthGate>
          )}
          {activePage === "account" && <CustomerAuthGate><CustomerAccount /></CustomerAuthGate>}
                    {activePage === "promo" && (
            <section className="customer-promotions-page">
              <div className="customer-promotions-heading">
                <span className="customer-promotions-icon"><Icon name="tag" size={27}/></span>
                <div>
                  <h1>Promo Kampong Tenga</h1>
                  <p>Nikmati penawaran spesial yang sedang berlaku.</p>
                </div>
              </div>

              {promotionError ? (
                <div className="promo-empty-state" role="alert">
                  <Icon name="alert-circle" size={30}/>
                  <strong>Promo belum dapat ditampilkan</strong>
                  <p>{promotionError}</p>
                </div>
              ) : activePromotions.length > 0 ? (
                <div className="customer-promotions-grid">
                  {activePromotions.map((promotion) => (
                    <article className="customer-promo-card customer-promo-card-large" key={promotion.id}>
                      <div className="customer-promo-discount">
                        <Icon name="tag" size={25}/>
                        <strong>
                          {promotion.discountType === "percentage"
                            ? `${promotion.discountValue}%`
                            : formatRupiah(promotion.discountValue)}
                        </strong>
                        <span>DISKON</span>
                      </div>
                      <div className="customer-promo-info">
                        <h2>{promotion.name}</h2>
                        {promotion.description && <p>{promotion.description}</p>}
                        <strong className="customer-promo-minimum">
                          Minimum pembelian {formatRupiah(promotion.minPurchase)}
                        </strong>
                        <span className="customer-promo-period">
                          Periode: {promotion.startDate} â€“ {promotion.endDate}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="promo-empty-state">
                  <Icon name="tag" size={36}/>
                  <strong>Belum ada promo aktif</strong>
                  <p>Silakan cek kembali nanti untuk penawaran terbaru dari Kampong Tenga.</p>
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      {backMessage && (
        <div className="back-exit-toast" role="status">
          {backMessage}
        </div>
      )}
      <nav className="mobile-bottom-nav" aria-label="Navigasi bawah">
        {navItems.map((item) => <button type="button" key={item.page} className={activePage === item.page || (item.page === "cart" && cartOpen) ? "bottom-nav-item active" : "bottom-nav-item"} onClick={() => openPage(item.page)}><span className="bottom-icon-wrap"><Icon name={item.icon} size={22}/>{item.page === "cart" && cartCount > 0 && <small>{cartCount}</small>}</span><span>{item.label}</span></button>)}
      </nav>

      {cartOpen && <div className="cart-overlay" onClick={() => setCartOpen(false)} role="presentation"><aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" onClick={(event) => event.stopPropagation()}>
        <div className="cart-drawer-header"><div><small>PESANANMU</small><h2 id="cart-title">Keranjang</h2></div><button type="button" onClick={() => setCartOpen(false)} aria-label="Tutup"><Icon name="close"/></button></div>
        <div className="cart-mode-summary"><Icon name="scooter"/><div><strong>Delivery</strong><small>Pesanan akan diantar ke alamatmu</small></div><button type="button" onClick={() => { setCartOpen(false); setActivePage("account"); }}>Alamat</button></div>
        {cartItems.length === 0 ? <div className="cart-empty"><Icon name="cart" size={42}/><h3>Keranjang masih kosong</h3><p>Pilih menu favoritmu untuk mulai memesan.</p><button type="button" onClick={() => { setCartOpen(false); setActivePage("home"); document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" }); }}>Jelajahi Menu</button></div> : <>
          <div className="cart-items">{cartItems.map(({ item, quantity }) => <div className="cart-item" key={item.id}><div className="cart-item-image"><img src={item.imageUrl || fallbackFoodImage(item)} alt="" onError={(event) => { event.currentTarget.src = fallbackFoodImage(item); }}/ ></div><div className="cart-item-info"><strong>{item.name}</strong><span>{formatRupiah(item.price)}</span><div className="quantity-control"><button type="button" onClick={() => changeQuantity(item.id, -1)} aria-label="Kurangi">-</button><span>{quantity}</span><button type="button" onClick={() => changeQuantity(item.id, 1)} aria-label="Tambah">+</button></div></div><strong className="cart-item-total">{formatRupiah(item.price * quantity)}</strong></div>)}</div>
          <div className="cart-drawer-footer"><div className="cart-total-row"><span>Total sementara</span><strong>{formatRupiah(cartTotal)}</strong></div><p>Biaya pengantaran dan detail pesanan dihitung pada tahap checkout.</p><button type="button" onClick={() => { setCartOpen(false); setActivePage("checkout"); }}>Lanjut ke Checkout</button></div>
        </>}
      </aside></div>}
    </div>
  );
}
export default App;
















