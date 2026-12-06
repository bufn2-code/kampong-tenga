export { initializeFirebase } from "./config/firebase";

export {
  createPhoneVerifier,
  sendPhoneOtp,
  verifyPhoneOtp,
  PhoneAuthProvider,
  signInWithGoogle,
  signOutUser,
} from "./auth";

export {
  isAdmin,
  getAdminAccess,
} from "./auth";

export {
  getAdminUsers,
  getAdminInvitations,
  createAdminInvitation,
  setAdminActiveStatus,
  setAdminPermissions,
  revokeAdminAccess,
  normalizeAdminEmail,
  ALL_ADMIN_PERMISSIONS,
  DEFAULT_ADMIN_PERMISSIONS,
} from "./firestore/adminManagement";

export type {
  AdminRole,
  AdminAccess,
  AdminUser,
  AdminInvitation,
  AdminPermission,
} from "./firestore/adminManagement";

export {
  getMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getMenuCategories,
  createMenuCategory,
  updateMenuCategory,
  deleteMenuCategory,
} from "./firestore/menu";

export type {
  MenuItem,
  MenuItemInput,
  MenuCategory,
  MenuCategoryInput,
} from "./firestore/menu";

export {
  getPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
} from "./firestore/promotions";

export type {
  Promotion,
  PromotionInput,
  PromotionDiscountType,
  PromotionType,
  FreeShippingCondition,
} from "./firestore/promotions";

export {
  getReceiptSettings,
  saveReceiptSettings,
  DEFAULT_RECEIPT_SETTINGS,
} from "./firestore/receiptSettings";

export type {
  ReceiptSettings,
  ReceiptWidth,
} from "./firestore/receiptSettings";

export {
  getCustomers,
  getCustomerProfile,
  saveCustomerProfile,
} from "./firestore/customers";

export type {
  Customer,
  CustomerProfile,
  SaveCustomerProfileInput,
} from "./firestore/customers";

export {
  createCustomerOrder,
  subscribeCustomerOrders,
  subscribeAllOrders,
  updateCustomerOrderStatus,
  updateCustomerOrderPaymentStatus,
} from "./firestore/orders";

export type {
  OrderStatus,
  PaymentStatus,
  OrderItemInput,
  CustomerOrder,
  CreateCustomerOrderInput,
} from "./firestore/orders";

export {
  getAppAppearance,
  subscribeAppAppearance,
  saveAppAppearance,
  DEFAULT_APP_APPEARANCE,
} from "./firestore/appAppearance";

export type {
  AppAppearance,
} from "./firestore/appAppearance";
