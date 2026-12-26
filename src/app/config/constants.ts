export const CURRENCY = {
  CODE: "BDT",
  SYMBOL: "৳",
  DECIMAL_PLACES: 2,
} as const;

/**
 * Delivery charge in BDT. It is charged once per seller, because every seller
 * sends a separate parcel. Change the numbers or the city list here.
 */
export const SHIPPING = {
  CITY_DISTRICTS: ["Dhaka", "Chattogram"],
  CITY_FEE: 60,
  OUTSIDE_FEE: 120,
} as const;

export const deliveryFeeFor = (district: string): number => {
  const isCity = SHIPPING.CITY_DISTRICTS.some(
    (city) => city.toLowerCase() === district.trim().toLowerCase(),
  );
  return isCity ? SHIPPING.CITY_FEE : SHIPPING.OUTSIDE_FEE;
};

export const RETURN_WINDOW_DAYS = 7;

export const PAYMENT_EXPIRY = {
  ONLINE_MINUTES: 30,
} as const;

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

export const RATE_LIMIT = {
  AUTH_LOGIN: { points: 5, duration: 300 },
  AUTH_REGISTER: { points: 3, duration: 300 },
  API_GENERAL: { points: 100, duration: 60 },
  PAYMENT: { points: 10, duration: 300 },
} as const;

export const ROLE_HIERARCHY: Record<string, number> = {
  CUSTOMER: 1,
  VENDOR: 2,
  ADMIN: 3,
  SUPER_ADMIN: 4,
} as const;

export const USER_ROLES = {
  CUSTOMER: "CUSTOMER",
  VENDOR: "VENDOR",
  ADMIN: "ADMIN",
  SUPER_ADMIN: "SUPER_ADMIN",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const ORDER_STATUS = {
  PENDING: "PENDING",
  PARTIALLY_FULFILLED: "PARTIALLY_FULFILLED",
  FULFILLED: "FULFILLED",
  CANCELLED: "CANCELLED",
  EXPIRED: "EXPIRED",
} as const;

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

export const SELLER_ORDER_STATUS = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  PROCESSING: "PROCESSING",
  SHIPPED: "SHIPPED",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED",
} as const;

export type SellerOrderStatus = (typeof SELLER_ORDER_STATUS)[keyof typeof SELLER_ORDER_STATUS];

export const PAYMENT_STATUS = {
  PENDING: "PENDING",
  PAID: "PAID",
  FAILED: "FAILED",
  EXPIRED: "EXPIRED",
  REFUNDED: "REFUNDED",
} as const;

export type PaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

export const PAYMENT_METHOD = {
  COD: "COD",
  ONLINE_GATEWAY: "ONLINE_GATEWAY",
} as const;

export type PaymentMethod = (typeof PAYMENT_METHOD)[keyof typeof PAYMENT_METHOD];

export const RETURN_STATUS = {
  REQUESTED: "REQUESTED",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  RECEIVED: "RECEIVED",
  COMPLETED: "COMPLETED",
} as const;

export type ReturnStatus = (typeof RETURN_STATUS)[keyof typeof RETURN_STATUS];

export const STOCK_MOVEMENT_TYPE = {
  INITIAL_STOCK: "INITIAL_STOCK",
  MANUAL_ADD: "MANUAL_ADD",
  MANUAL_DEDUCT: "MANUAL_DEDUCT",
  MANUAL_CORRECTION: "MANUAL_CORRECTION",
  ORDER_RESERVE: "ORDER_RESERVE",
  ORDER_RELEASE: "ORDER_RELEASE",
  ORDER_DEDUCT: "ORDER_DEDUCT",
  RETURN_RESTOCK: "RETURN_RESTOCK",
} as const;

export type StockMovementType = (typeof STOCK_MOVEMENT_TYPE)[keyof typeof STOCK_MOVEMENT_TYPE];

export const SELLER_STATUS = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  SUSPENDED: "SUSPENDED",
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
} as const;

export type SellerStatus = (typeof SELLER_STATUS)[keyof typeof SELLER_STATUS];

export const PRODUCT_STATUS = {
  DRAFT: "DRAFT",
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  ARCHIVED: "ARCHIVED",
} as const;

export type ProductStatus = (typeof PRODUCT_STATUS)[keyof typeof PRODUCT_STATUS];
