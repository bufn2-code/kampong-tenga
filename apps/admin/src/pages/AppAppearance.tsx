import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import {
  DEFAULT_APP_APPEARANCE,
  getAppAppearance,
  saveAppAppearance,
  type AppAppearance as AppAppearanceSettings,
} from "@kampong-tenga/firebase";
import { db } from "../lib/firebase";
import "./AppAppearance.css";

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

const categoryLabels = [
  { key: "makanan", label: "Makanan" },
  { key: "minuman", label: "Minuman" },
  { key: "cemilan", label: "Cemilan" },
  { key: "kopi", label: "Kopi" },
] as const;

type UploadFiles = Record<string, File>;
type AppearanceMenuItem = {
  id: string;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  categoryId?: string;
  isAvailable: boolean;
  isFeatured?: boolean;
};
type AppearanceCategory = { id: string; name: string };

async function uploadImage(file: File): Promise<string> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error(
      "Konfigurasi Cloudinary belum tersedia. Periksa VITE_CLOUDINARY_CLOUD_NAME dan VITE_CLOUDINARY_UPLOAD_PRESET.",
    );
  }

  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", UPLOAD_PRESET);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    { method: "POST", body },
  );
  const result = await response.json();

  if (!response.ok || !result.secure_url) {
    throw new Error(
      result?.error?.message || "Gagal mengunggah gambar ke Cloudinary.",
    );
  }

  return result.secure_url as string;
}

export default function AppAppearance() {
  const [previewCarouselIndex, setPreviewCarouselIndex] = useState(0);
  const [settings, setSettings] = useState<AppAppearanceSettings>(
    DEFAULT_APP_APPEARANCE,
  );
  const [files, setFiles] = useState<UploadFiles>({});
  const [menuItems, setMenuItems] = useState<AppearanceMenuItem[]>([]);
  const [menuCategories, setMenuCategories] = useState<AppearanceCategory[]>([]);
  const [menuSearch, setMenuSearch] = useState("");
  const [menuCategoryFilter, setMenuCategoryFilter] = useState("all");
  const [showSelectedOnly, setShowSelectedOnly] = useState(false);
  const [mainMenuSearch, setMainMenuSearch] = useState("");
  const [mainMenuCategoryFilter, setMainMenuCategoryFilter] = useState("all");
  const [showMainMenuSelectedOnly, setShowMainMenuSelectedOnly] = useState(false);
  const [activeAppearanceGroup, setActiveAppearanceGroup] = useState("brand");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    getAppAppearance(db)
      .then((value) => {
        if (active) setSettings(value);
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Pengaturan tampilan gagal dimuat.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const menuQuery = query(collection(db, "menuItems"), where("isAvailable", "==", true));
    const categoryQuery = query(collection(db, "menuCategories"));

    const unsubscribeMenu = onSnapshot(
      menuQuery,
      (snapshot) => {
        const items = snapshot.docs.map((item) => ({
          id: item.id,
          ...(item.data() as Omit<AppearanceMenuItem, "id">),
        }));
        setMenuItems(items);
      },
      (reason) => setError(reason.message || "Daftar menu gagal dimuat."),
    );

    const unsubscribeCategories = onSnapshot(
      categoryQuery,
      (snapshot) => {
        setMenuCategories(snapshot.docs.map((category) => ({
          id: category.id,
          name: String(category.data().name || "Kategori tanpa nama"),
        })));
      },
      (reason) => setError(reason.message || "Kategori menu gagal dimuat."),
    );

    return () => {
      unsubscribeMenu();
      unsubscribeCategories();
    };
  }, []);

  useEffect(() => {
    if (settings.specialMenuConfigured || menuItems.length === 0 || settings.specialMenuIds.length > 0) {
      return;
    }

    const legacyFeaturedIds = menuItems
      .filter((item) => item.isFeatured)
      .slice(0, 4)
      .map((item) => item.id);

    if (legacyFeaturedIds.length > 0) {
      setSettings((current) =>
        current.specialMenuConfigured || current.specialMenuIds.length > 0
          ? current
          : { ...current, specialMenuIds: legacyFeaturedIds },
      );
    }
  }, [menuItems, settings.specialMenuConfigured, settings.specialMenuIds.length]);

  const selectedSpecialItems = useMemo(
    () => settings.specialMenuIds
      .map((id) => menuItems.find((item) => item.id === id))
      .filter((item): item is AppearanceMenuItem => Boolean(item)),
    [settings.specialMenuIds, menuItems],
  );

  function getMainMenuCategoryKey(item: AppearanceMenuItem): string | null {
    const categoryName = menuCategories
      .find((category) => category.id === item.categoryId)?.name || "";
    const value = `${categoryName} ${item.name} ${item.description || ""}`
      .toLocaleLowerCase("id-ID");

    if (/cemilan|snack|jajanan|makanan ringan/.test(value)) return "cemilan";
    if (/minuman|minum|drink|beverage/.test(value)) return "minuman";
    if (/kopi|coffee/.test(value)) return "kopi";
    if (/makanan|food|main course|makanan utama/.test(value)) return "makanan";

    return null;
  }

  const autoMainMenuIds = useMemo(() => {
    const result: string[] = [];

    for (const category of categoryLabels) {
      const categoryItems = menuItems.filter(
        (item) => getMainMenuCategoryKey(item) === category.key,
      );

      result.push(...categoryItems.slice(0, 3).map((item) => item.id));
    }

    return result.slice(0, 12);
  }, [menuItems, menuCategories]);

  const effectiveMainMenuIds = settings.mainMenuConfigured
    ? settings.mainMenuIds.slice(0, 12)
    : autoMainMenuIds;

  const selectedMainMenuItems = useMemo(
    () => effectiveMainMenuIds
      .map((id) => menuItems.find((item) => item.id === id))
      .filter((item): item is AppearanceMenuItem => Boolean(item)),
    [effectiveMainMenuIds, menuItems],
  );

  const filteredMainMenuItems = useMemo(() => {
    const search = mainMenuSearch.trim().toLocaleLowerCase("id-ID");

    return menuItems
      .filter((item) => {
        const matchesSearch =
          !search ||
          item.name.toLocaleLowerCase("id-ID").includes(search) ||
          (item.description || "").toLocaleLowerCase("id-ID").includes(search);

        const matchesCategory =
          mainMenuCategoryFilter === "all" ||
          item.categoryId === mainMenuCategoryFilter;

        const matchesSelected =
          !showMainMenuSelectedOnly ||
          effectiveMainMenuIds.includes(item.id);

        return matchesSearch && matchesCategory && matchesSelected;
      })
      .sort((a, b) => a.name.localeCompare(b.name, "id-ID"));
  }, [
    menuItems,
    mainMenuSearch,
    mainMenuCategoryFilter,
    showMainMenuSelectedOnly,
    effectiveMainMenuIds,
  ]);

  const filteredSpecialMenuItems = useMemo(() => {
    const search = menuSearch.trim().toLocaleLowerCase("id-ID");
    return menuItems.filter((item) => {
      const matchesSearch = !search ||
        item.name.toLocaleLowerCase("id-ID").includes(search) ||
        (item.description || "").toLocaleLowerCase("id-ID").includes(search);
      const matchesCategory = menuCategoryFilter === "all" || item.categoryId === menuCategoryFilter;
      const matchesSelected = !showSelectedOnly || settings.specialMenuIds.includes(item.id);
      return matchesSearch && matchesCategory && matchesSelected;
    }).sort((a, b) => a.name.localeCompare(b.name, "id-ID"));
  }, [menuItems, menuSearch, menuCategoryFilter, showSelectedOnly, settings.specialMenuIds]);

  function toggleSpecialMenu(menuId: string) {
    setSettings((current) => {
      const exists = current.specialMenuIds.includes(menuId);
      if (!exists && current.specialMenuIds.length >= 4) return current;
      const specialMenuIds = exists
        ? current.specialMenuIds.filter((id) => id !== menuId)
        : [...current.specialMenuIds, menuId];
      return { ...current, specialMenuIds, specialMenuConfigured: true };
    });
  }

  function toggleMainMenu(menuId: string) {
    setSettings((current) => {
      const currentIds = current.mainMenuConfigured
        ? current.mainMenuIds
        : autoMainMenuIds;

      const exists = currentIds.includes(menuId);

      if (exists) {
        return {
          ...current,
          mainMenuIds: currentIds.filter((id) => id !== menuId),
          mainMenuConfigured: true,
        };
      }

      if (currentIds.length >= 12) return current;

      const selectedInCategory = currentIds.filter((id) => {
        const item = menuItems.find((entry) => entry.id === id);
        return item && getMainMenuCategoryKey(item) ===
          getMainMenuCategoryKey(menuItems.find((entry) => entry.id === menuId)!);
      });

      if (selectedInCategory.length >= 3) return current;

      return {
        ...current,
        mainMenuIds: [...currentIds, menuId],
        mainMenuConfigured: true,
      };
    });
  }

  function chooseFile(
    key: string,
    event: ChangeEvent<HTMLInputElement>,
    onPreview: (url: string) => void,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Format gambar harus JPG, PNG, atau WEBP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran gambar maksimal 5 MB.");
      return;
    }

    setError("");
    setSuccess("");
    setFiles((current) => ({ ...current, [key]: file }));
    onPreview(URL.createObjectURL(file));
  }

  function updateCategoryImage(
    key: keyof AppAppearanceSettings["categoryImages"],
    imageUrl: string,
  ) {
    setSettings((current) => ({
      ...current,
      categoryImages: { ...current.categoryImages, [key]: imageUrl },
    }));
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const next: AppAppearanceSettings = {
        ...settings,
        categoryImages: { ...settings.categoryImages },
        specialMenuIds: [...settings.specialMenuIds],
        specialMenuConfigured: true,
        mainMenuIds: [...settings.mainMenuIds],
        mainMenuConfigured: settings.mainMenuConfigured,
      };

      const logoFile = files.logo;
      if (logoFile) next.logoUrl = await uploadImage(logoFile);

      for (const category of categoryLabels) {
        const file = files[`category:${category.key}`];
        if (file) {
          next.categoryImages[category.key] = await uploadImage(file);
        }
      }

      const assetFields = [
        ["headerBackground", "headerBackgroundUrl"],
        ["androidIcon", "androidIconUrl"],
        ["adminLogo", "adminLogoUrl"],
        ["adminFavicon", "adminFaviconUrl"],
      ] as const;
      for (const [fileKey, settingKey] of assetFields) {
        const file = files[fileKey];
        if (file) next[settingKey] = await uploadImage(file);
      }

      await saveAppAppearance(db, next);

      setSettings(next);
      setFiles({});
      setSuccess(
        "Tampilan berhasil disimpan. Aplikasi customer akan menerima perubahan secara otomatis.",
      );
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Gagal menyimpan pengaturan tampilan.",
      );
    } finally {
      setSaving(false);
    }
  }



  return (
    <div className="page-content kt-appearance-page">
      <section className="page-heading kt-appearance-heading">
        <div>
          <div className="eyebrow">KONTROL TAMPILAN CUSTOMER</div>
          <h1>Tampilan Aplikasi</h1>
          <p>
            Kelola identitas visual customer, ikon Android, identitas dashboard, foto kategori, dan Menu Spesial.
          </p>
        </div>
        <button
          type="button"
          className="primary-button kt-appearance-save"
          onClick={() => void handleSave()}
          disabled={loading || saving}
        >
          {saving ? "Menyimpan..." : "Simpan Perubahan"}
        </button>
      </section>

      {error && <div className="kt-appearance-alert error">{error}</div>}
      {success && (
        <div className="kt-appearance-alert success">{success}</div>
      )}

      {loading ? (
        <div className="surface kt-appearance-loading">
          Memuat pengaturan tampilan...
        </div>
      ) : (
        <div className="kt-appearance-layout">
          <div className="kt-appearance-editor">
            <div className="kt-appearance-groups">
              {[
                { id: "brand", number: "01", title: "Logo & Header", description: "Logo aplikasi dan header customer" },
                { id: "identity", number: "02", title: "Identitas Android & Dashboard", description: "Ikon Android dan identitas dashboard" },
                { id: "categories", number: "03", title: "Foto Kategori", description: "Gambar untuk setiap kategori menu" },
                { id: "special", number: "04", title: "Menu Spesial", description: "Carousel Menu Spesial Kampong Tenga" },
                { id: "main", number: "05", title: "Menu Utama", description: "Pilihan menu di beranda customer" },
              ].map((group) => {
                const active = activeAppearanceGroup === group.id;

                return (
                  <button
                    key={group.id}
                    type="button"
                    className={`kt-appearance-group-button ${active ? "active" : ""}`}
                    onClick={() => setActiveAppearanceGroup(group.id)}
                    aria-pressed={active}
                    style={{
                      textAlign: "left",
                      padding: "16px",
                      borderRadius: "12px",
                      border: active ? "2px solid #238653" : "1px solid #dce5df",
                      background: active ? "#eff8f2" : "#ffffff",
                      color: "#24352b",
                      cursor: "pointer",
                      minWidth: 0,
                    }}
                  >
                    <span style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#238653", marginBottom: "7px" }}>
                      KELOMPOK {group.number}
                    </span>
                    <strong style={{ display: "block", fontSize: "14px", lineHeight: 1.4 }}>
                      {group.title}
                    </strong>
                    <span style={{ display: "block", fontSize: "12px", color: "#718078", marginTop: "5px", lineHeight: 1.5 }}>
                      {group.description}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeAppearanceGroup === "brand" && (
<section className="surface kt-appearance-card">
              <div className="kt-appearance-card-heading">
                <div>
                  <span className="kt-appearance-step">01</span>
                  <h2>Logo Aplikasi</h2>
                  <p>Logo yang digunakan pada identitas customer.</p>
                </div>
              </div>

              <div className="kt-appearance-logo-row">
                <div className="kt-appearance-logo-preview">
                  {settings.logoUrl ? (
                    <img src={settings.logoUrl} alt="Logo aplikasi" />
                  ) : (
                    <span>KT</span>
                  )}
                </div>
                <div className="kt-appearance-upload-copy">
                  <strong>Gambar logo</strong>
                  <small>JPG, PNG, atau WEBP Â· Maksimal 5 MB</small>
                  <label className="kt-appearance-upload">
                    Pilih Logo
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) =>
                        chooseFile("logo", event, (url) =>
                          setSettings((current) => ({
                            ...current,
                            logoUrl: url,
                          })),
                        )
                      }
                    />
                  </label>
                </div>
              </div>
            </section>) }

            {activeAppearanceGroup === "brand" && (
<section className="surface kt-appearance-card">
              <div className="kt-appearance-card-heading">
                <div>
                  <span className="kt-appearance-step">02</span>
                  <h2>Header Customer</h2>
                  <p>Atur foto cafe di belakang logo serta ukuran logo yang tampil di aplikasi customer.</p>
                </div>
              </div>
              <div className="kt-appearance-brand-settings">
                <div className="kt-appearance-brand-image">
                  <img src={settings.headerBackgroundUrl} alt="Latar header customer" />
                  <label className="kt-appearance-upload">
                    Ganti Foto Latar
                    <input type="file" accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => chooseFile("headerBackground", event, (url) =>
                        setSettings((current) => ({ ...current, headerBackgroundUrl: url }))
                      )} />
                  </label>
                </div>
                <div className="kt-appearance-range-grid">
                  <label>Ukuran logo customer <strong>{settings.customerLogoScale}%</strong>
                    <input type="range" min="40" max="100" step="1" value={settings.customerLogoScale}
                      onChange={(event) => setSettings((current) => ({ ...current, customerLogoScale: Number(event.target.value) }))} />
                  </label>
                  <label>Blur foto latar <strong>{settings.headerBackgroundBlur}px</strong>
                    <input type="range" min="0" max="12" step="1" value={settings.headerBackgroundBlur}
                      onChange={(event) => setSettings((current) => ({ ...current, headerBackgroundBlur: Number(event.target.value) }))} />
                  </label>
                  <label>Gelap overlay <strong>{Math.round(settings.headerOverlayOpacity * 100)}%</strong>
                    <input type="range" min="0" max="80" step="1" value={Math.round(settings.headerOverlayOpacity * 100)}
                      onChange={(event) => setSettings((current) => ({ ...current, headerOverlayOpacity: Number(event.target.value) / 100 }))} />
                  </label>
                </div>
              </div>
              <input className="kt-appearance-url" value={settings.headerBackgroundUrl}
                onChange={(event) => setSettings((current) => ({ ...current, headerBackgroundUrl: event.target.value }))}
                aria-label="URL foto latar header" placeholder="URL foto latar header" />
            </section>) }

            {activeAppearanceGroup === "identity" && (
<section className="surface kt-appearance-card">
              <div className="kt-appearance-card-heading">
                <div>
                  <span className="kt-appearance-step">03</span>
                  <h2>Identitas Android dan Dashboard</h2>
                  <p>Atur ikon aplikasi Android, logo sidebar admin, dan favicon tab browser dashboard.</p>
                </div>
              </div>
              <div className="kt-appearance-identity-grid">
                {([
                  ["androidIcon", "androidIconUrl", "Ikon Aplikasi Android", "Ikon launcher Android. Perubahan memerlukan build APK baru."],
                  ["adminLogo", "adminLogoUrl", "Logo Dashboard Admin", "Logo yang tampil di sidebar dashboard."],
                  ["adminFavicon", "adminFaviconUrl", "Favicon Dashboard", "Ikon kecil pada tab browser."],
                ] as const).map(([fileKey, settingKey, label, description]) => (
                  <div className="kt-appearance-identity-item" key={fileKey}>
                    <div className="kt-appearance-identity-preview">
                      {settings[settingKey] ? <img src={settings[settingKey]} alt={label} /> : <span>{fileKey === "androidIcon" ? "APP" : fileKey === "adminLogo" ? "KT" : "ICO"}</span>}
                    </div>
                    <div className="kt-appearance-upload-copy">
                      <strong>{label}</strong>
                      <small>{description}</small>
                      <label className="kt-appearance-upload">Pilih Gambar
                        <input type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml"
                          onChange={(event) => chooseFile(fileKey, event, (url) =>
                            setSettings((current) => ({ ...current, [settingKey]: url }))
                          )} />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </section>) }

            {activeAppearanceGroup === "categories" && (
<section className="surface kt-appearance-card">
              <div className="kt-appearance-card-heading">
                <div>
                  <span className="kt-appearance-step">04</span>
                  <h2>Foto Kategori</h2>
                  <p>
                    Foto realistis untuk Makanan, Minuman, Cemilan, dan Kopi.
                  </p>
                </div>
              </div>

              <div className="kt-appearance-category-grid">
                {categoryLabels.map((category) => (
                  <div className="kt-appearance-category" key={category.key}>
                    <img
                      src={settings.categoryImages[category.key]}
                      alt={category.label}
                    />
                    <strong>{category.label}</strong>
                    <label className="kt-appearance-upload">
                      Ganti Foto
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) =>
                          chooseFile(
                            `category:${category.key}`,
                            event,
                            (url) =>
                              updateCategoryImage(category.key, url),
                          )
                        }
                      />
                    </label>
                    <input
                      className="kt-appearance-url"
                      value={settings.categoryImages[category.key]}
                      onChange={(event) =>
                        updateCategoryImage(category.key, event.target.value)
                      }
                      aria-label={`URL gambar ${category.label}`}
                      placeholder="URL gambar"
                    />
                  </div>
                ))}
              </div>
            </section>) }

            {activeAppearanceGroup === "special" && (
<section className="surface kt-appearance-card">
              <div className="kt-appearance-card-heading">
                <div>
                  <span className="kt-appearance-step">03</span>
                  <h2>Menu Spesial Kampong Tenga</h2>
                  <p>
                    Pilih menu yang ingin ditampilkan pada carousel Menu Spesial
                    di halaman utama customer. Foto dan harga mengikuti data menu.
                  </p>
                </div>
              </div>

              <div className="kt-special-menu-summary">
                <div>
                  <strong>{settings.specialMenuIds.length} / 4 menu dipilih</strong>
                  <span>Pilih menu yang akan muncul bergantian di halaman customer.</span>
                </div>
                <div className="kt-special-menu-count" aria-label="Jumlah menu dipilih">
                  {settings.specialMenuIds.length}/4
                </div>
              </div>

              {selectedSpecialItems.length > 0 && (
                <div className="kt-special-selected-strip">
                  {selectedSpecialItems.map((item, index) => (
                    <div className="kt-special-selected-chip" key={item.id}>
                      <span>{index + 1}</span>
                      <img src={item.imageUrl || "/placeholder-food.png"} alt="" />
                      <strong title={item.name}>{item.name}</strong>
                      <button type="button" onClick={() => toggleSpecialMenu(item.id)} aria-label={`Hapus ${item.name}`}>Ã—</button>
                    </div>
                  ))}
                </div>
              )}

              <div className="kt-special-menu-toolbar">
                <label className="kt-special-menu-search">
                  <span aria-hidden="true">âŒ•</span>
                  <input
                    type="search"
                    value={menuSearch}
                    onChange={(event) => setMenuSearch(event.target.value)}
                    placeholder="Cari nama atau deskripsi menu..."
                    aria-label="Cari menu spesial"
                  />
                  {menuSearch && <button type="button" onClick={() => setMenuSearch("")} aria-label="Hapus pencarian">Ã—</button>}
                </label>
                <select
                  className="kt-special-menu-category"
                  value={menuCategoryFilter}
                  onChange={(event) => setMenuCategoryFilter(event.target.value)}
                  aria-label="Filter kategori menu"
                >
                  <option value="all">Semua kategori</option>
                  {menuCategories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </div>

              <div className="kt-special-menu-filter-row">
                <span>{filteredSpecialMenuItems.length} menu ditemukan</span>
                <button
                  type="button"
                  className={showSelectedOnly ? "active" : ""}
                  onClick={() => setShowSelectedOnly((value) => !value)}
                >
                  {showSelectedOnly ? "Tampilkan semua menu" : "Tampilkan yang dipilih"}
                </button>
              </div>

              <div className="kt-special-menu-list">
                {menuItems.length === 0 ? (
                  <div className="kt-appearance-empty">Belum ada menu terdaftar di database.</div>
                ) : filteredSpecialMenuItems.length === 0 ? (
                  <div className="kt-appearance-empty">Tidak ada menu yang cocok. Coba kata kunci atau kategori lain.</div>
                ) : filteredSpecialMenuItems.map((item) => {
                  const selected = settings.specialMenuIds.includes(item.id);
                  const categoryName = menuCategories.find((category) => category.id === item.categoryId)?.name || "Tanpa kategori";
                  const disabled = !selected && settings.specialMenuIds.length >= 4;
                  return (
                    <label className={`kt-special-menu-option ${selected ? "selected" : ""} ${disabled ? "limit-reached" : ""}`} key={item.id}>
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={disabled}
                        onChange={() => toggleSpecialMenu(item.id)}
                      />
                      <img src={item.imageUrl || "/placeholder-food.png"} alt="" />
                      <span className="kt-special-menu-info">
                        <strong>{item.name}</strong>
                        <small>{categoryName} Â· Rp {Number(item.price || 0).toLocaleString("id-ID")}</small>
                      </span>
                      <span className="kt-special-menu-check">{selected ? "Dipilih" : disabled ? "Penuh" : "Pilih"}</span>
                    </label>
                  );
                })}
              </div>
              <p className="kt-appearance-preview-note">
                Pilihan ditampilkan sesuai urutan pada daftar pilihan di atas. Maksimal 4 menu.
                Pencarian dan filter hanya membantu menemukan menu, tidak mengubah pilihan yang sudah disimpan.
              </p>
            </section>) }

            {activeAppearanceGroup === "main" && (
<section className="kt-special-menu-section">
              <div className="kt-section-heading">
                <div>
                  <h2>Menu Utama</h2>
                  <p>Atur menu yang tampil pada daftar menu utama di beranda customer.</p>
                </div>
              </div>

              <div className="kt-special-menu-summary">
                <div>
                  <strong>{effectiveMainMenuIds.length} / 12 menu dipilih</strong>
                  <span>Maksimal 3 menu untuk setiap kategori.</span>
                </div>
                <div className="kt-special-menu-count">
                  {effectiveMainMenuIds.length}/12
                </div>
              </div>

              {selectedMainMenuItems.length > 0 && (
                <div className="kt-special-selected-strip">
                  {selectedMainMenuItems.map((item, index) => (
                    <div className="kt-special-selected-chip" key={item.id}>
                      <span>{index + 1}</span>
                      <img src={item.imageUrl || "/placeholder-food.png"} alt="" />
                      <strong title={item.name}>{item.name}</strong>
                      <button
                        type="button"
                        onClick={() => toggleMainMenu(item.id)}
                        aria-label={`Hapus ${item.name} dari Menu Utama`}
                      >
                        Ã—
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="kt-special-menu-toolbar">
                <input
                  className="kt-special-menu-search"
                  type="search"
                  value={mainMenuSearch}
                  onChange={(event) => setMainMenuSearch(event.target.value)}
                  placeholder="Cari menu untuk Menu Utama..."
                />

                <select
                  className="kt-special-menu-category"
                  value={mainMenuCategoryFilter}
                  onChange={(event) => setMainMenuCategoryFilter(event.target.value)}
                >
                  <option value="all">Semua kategori</option>
                  {menuCategories.map((category) => (
                    <option value={category.id} key={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                <label className="kt-special-menu-filter-row">
                  <input
                    type="checkbox"
                    checked={showMainMenuSelectedOnly}
                    onChange={(event) => setShowMainMenuSelectedOnly(event.target.checked)}
                  />
                  Hanya yang dipilih
                </label>
              </div>

              <div className="kt-special-menu-list">
                {filteredMainMenuItems.length === 0 ? (
                  <div className="kt-appearance-empty">
                    Tidak ada menu yang cocok.
                  </div>
                ) : filteredMainMenuItems.map((item) => {
                  const selected = effectiveMainMenuIds.includes(item.id);
                  const categoryKey = getMainMenuCategoryKey(item);
                  const selectedInCategory = selectedMainMenuItems.filter(
                    (entry) => getMainMenuCategoryKey(entry) === categoryKey,
                  ).length;

                  const disabled =
                    !selected &&
                    (
                      effectiveMainMenuIds.length >= 12 ||
                      !categoryKey ||
                      selectedInCategory >= 3
                    );

                  const categoryName =
                    menuCategories.find((category) => category.id === item.categoryId)?.name ||
                    "Tanpa kategori";

                  return (
                    <label
                      className={`kt-special-menu-option ${selected ? "selected" : ""} ${disabled ? "limit-reached" : ""}`}
                      key={item.id}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={disabled}
                        onChange={() => toggleMainMenu(item.id)}
                      />
                      <img src={item.imageUrl || "/placeholder-food.png"} alt="" />
                      <span className="kt-special-menu-info">
                        <strong>{item.name}</strong>
                        <small>{categoryName}</small>
                        <small>Rp {Number(item.price || 0).toLocaleString("id-ID")}</small>
                      </span>
                      <span className="kt-special-menu-check">
                        {selected ? "Dipilih" : "Pilih"}
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="kt-appearance-preview-note">
                Jika belum pernah diatur, sistem otomatis menampilkan maksimal 3 menu
                dari setiap kategori. Pengaturan ini tidak mengubah Menu Spesial.
              </div>
            </section>) }
            <button
              type="button"
              className="primary-button kt-appearance-save-bottom"
              onClick={() => void handleSave()}
              disabled={saving}
            >
              {saving ? "Menyimpan..." : "Simpan Semua Perubahan"}
            </button>
          </div>

          <aside className="kt-appearance-preview-column">
            <div className="kt-appearance-preview-sticky">
              <div className="kt-appearance-preview-heading">
                <div>
                  <span className="eyebrow">LIVE PREVIEW</span>
                  <h2>Pratinjau Customer</h2>
                </div>
                <span className="kt-appearance-live-dot">LANGSUNG</span>
              </div>

              <div className="kt-phone-preview">
  <div className="kt-phone-frame">
    <div className="kt-phone-island">
      <span />
    </div>

    <div className="kt-phone-screen">
      <div className="kt-phone-status">
        <span>9:41</span>
        <span className="kt-phone-status-icons"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 16h2v-3H2zm4 0h2V9H6zm4 0h2V6h-2zm4 0h2V3h-2z"/></svg><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 7a12 12 0 0 1 16 0M5 10a8 8 0 0 1 10 0m-7 3a4 4 0 0 1 4 0"/><circle cx="10" cy="16" r="1"/></svg><svg viewBox="0 0 24 20" aria-hidden="true"><rect x="2" y="4" width="18" height="12" rx="2"/><path d="M21 8v4"/><rect x="4.5" y="6.5" width="13" height="7" rx="1" className="battery-fill"/></svg></span>
      </div>

      <header
  className="kt-phone-header"
  style={{
    backgroundImage: `linear-gradient(115deg, rgba(15,43,24,${0.68}), rgba(20,48,28,${0.42})), linear-gradient(rgba(18,30,21,${settings.headerOverlayOpacity}), rgba(18,30,21,${settings.headerOverlayOpacity})), url("${settings.headerBackgroundUrl || DEFAULT_APP_APPEARANCE.headerBackgroundUrl}")`,
    backgroundPosition: "center, center, center 48%",
    backgroundSize: "cover, cover, cover",
    backgroundRepeat: "no-repeat",
  }}
>
  <div className="kt-phone-logo">
    {settings.logoUrl ? (
      <img
        src={settings.logoUrl}
        alt="Logo Kampong Tenga"
        style={{
          width: `${120 * settings.customerLogoScale / 100}px`,
          height: `${120 * settings.customerLogoScale / 100}px`,
          maxWidth: "120px",
          maxHeight: "120px",
          objectFit: "contain",
        }}
      />
    ) : (
      <span>KT</span>
    )}
  </div>
</header>

      <div className="kt-phone-content">
        <div className="kt-phone-search">
          <span><svg className="kt-preview-icon search-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg></span>
          <span>Cari menu favorit...</span>
        </div>

        {selectedSpecialItems.length > 0 && (
          <section className="kt-phone-special-carousel">
            {(() => {
              const index = previewCarouselIndex % selectedSpecialItems.length;
              const item = selectedSpecialItems[index];

              return (
                <article className="kt-phone-special-slide" key={item.id}>
                  <img
                    className="kt-phone-special-image"
                    src={item.imageUrl || "/placeholder-food.png"}
                    alt={item.name}
                  />
                  <div className="kt-phone-special-shade" />
                  <div className="kt-phone-special-copy">
                    <small>MENU SPESIAL KAMPONG TENGA</small>
                    <strong>{item.name}</strong>
                    <span>
                      Rp {Number(item.price || 0).toLocaleString("id-ID")}
                    </span>
                    <div className="kt-phone-special-cta">
                      Tambah ke Keranjang
                    </div>
                  </div>
                </article>
              );
            })()}

            {selectedSpecialItems.length > 1 && (
              <>
                <button
                  type="button"
                  className="kt-phone-special-arrow previous"
                  aria-label="Menu sebelumnya"
                  onClick={() =>
                    setPreviewCarouselIndex((current) =>
                      (current - 1 + selectedSpecialItems.length) %
                      selectedSpecialItems.length
                    )
                  }
                >
                  ‹
                </button>

                <button
                  type="button"
                  className="kt-phone-special-arrow next"
                  aria-label="Menu berikutnya"
                  onClick={() =>
                    setPreviewCarouselIndex((current) =>
                      (current + 1) % selectedSpecialItems.length
                    )
                  }
                >
                  ›
                </button>

                <div className="kt-phone-special-dots">
                  {selectedSpecialItems.map((item, index) => (
                    <button
                      type="button"
                      key={item.id}
                      className={
                        index === previewCarouselIndex % selectedSpecialItems.length
                          ? "active"
                          : ""
                      }
                      aria-label={`Tampilkan ${item.name}`}
                      onClick={() => setPreviewCarouselIndex(index)}
                    />
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        <section className="kt-phone-section">
          <div className="kt-phone-section-heading">
            <strong>Kategori</strong>
            <small>Lihat Semua</small>
          </div>

          <div className="kt-phone-categories">
            <div className="kt-phone-category-all">
              <span><svg className="kt-preview-icon grid-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></span>
              <strong>Semua</strong>
            </div>

            {categoryLabels.map((category) => (
              <div key={category.key}>
                <img
                  src={settings.categoryImages[category.key]}
                  alt={category.label}
                />
                <strong>{category.label}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="kt-phone-section">
          <div className="kt-phone-section-heading">
            <strong>Menu Favorit</strong>
            <small>Lihat Semua</small>
          </div>

          <div className="kt-phone-menu-grid">
            {menuItems.slice(0, 4).map((item) => (
              <article className="kt-phone-menu-card" key={item.id}>
                <div className="kt-phone-menu-image">
                  <img
                    src={item.imageUrl || "/placeholder-food.png"}
                    alt={item.name}
                  />
                  <span><svg className="kt-preview-icon favorite-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.75 5.57 6.15.89-4.45 4.34 1.05 6.13L12 17.04l-5.5 2.89 1.05-6.13L3.1 9.46l6.15-.89L12 3Z"/></svg></span>
                </div>
                <div className="kt-phone-menu-info">
                  <strong>{item.name}</strong>
                  <div>
                    <b>Rp {Number(item.price || 0).toLocaleString("id-ID")}</b>
                    <span>+</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="kt-phone-section kt-phone-main-section"><div className="kt-phone-section-heading"><strong>Menu Utama</strong>
            <small>{selectedMainMenuItems.length} menu</small>
          </div>

          <div className="kt-phone-menu-grid">
            {selectedMainMenuItems.map((item) => (
              <article className="kt-phone-menu-card" key={item.id}>
                <div className="kt-phone-menu-image">
                  <img
                    src={item.imageUrl || "/placeholder-food.png"}
                    alt={item.name}
                  />
                  <span><svg className="kt-preview-icon favorite-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.75 5.57 6.15.89-4.45 4.34 1.05 6.13L12 17.04l-5.5 2.89 1.05-6.13L3.1 9.46l6.15-.89L12 3Z"/></svg></span>
                </div>
                <div className="kt-phone-menu-info">
                  <strong>{item.name}</strong>
                  <div>
                    <b>Rp {Number(item.price || 0).toLocaleString("id-ID")}</b>
                    <span>+</span>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {selectedMainMenuItems.length === 0 && (
            <div className="kt-phone-empty">
              Menu utama belum dipilih.
            </div>
          )}
        </section>
      </div>

      <div className="kt-phone-bottom-nav">
        <div className="active"><span><svg className="kt-preview-icon nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z"/></svg></span><small>Beranda</small></div>
        <div><span><svg className="kt-preview-icon nav-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/></svg></span><small>Menu</small></div>
        <div><span><svg className="kt-preview-icon nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12a2 2 0 0 1 2 2v16l-8-4-8 4V5a2 2 0 0 1 2-2Z"/><path d="M9 8h6M9 12h6"/></svg></span><small>Pesanan</small></div>
        <div><span><svg className="kt-preview-icon nav-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></span><small>Akun</small></div>
      </div>
    </div>
  </div>
  <div className="kt-phone-home-indicator" />
</div>

              <p className="kt-appearance-preview-note">
                Pratinjau mengikuti perubahan yang sedang kamu atur. Perubahan
                baru tampil di customer setelah disimpan.
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

