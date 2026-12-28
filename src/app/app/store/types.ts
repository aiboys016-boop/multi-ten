export interface Category {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  sortOrder?: number;
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  images: string[];
  variants: string[];
  isAvailable: boolean;
  sortOrder?: number;
  /** How many are left; null = the shop doesn't count stock */
  stock: number | null;
  categoryId: string | null;
  category: { id: string; name: string } | null;
}

export type OrderStatus = "PENDING" | "SENT_TO_WHATSAPP" | "CONFIRMED" | "COMPLETED" | "CANCELLED";

/** CLAIMED: the buyer says so, nobody at the shop has looked yet */
export type OrderPayment = "UNPAID" | "CLAIMED" | "PAID";

export interface Order {
  id: string;
  orderNumber: number;
  totalAmount: number;
  status: OrderStatus;
  payment: OrderPayment;
  paymentRef: string | null;
  customerName: string | null;
  customerPhone: string | null;
  customerNote: string | null;
  createdAt: string;
  items: { id: string; productName: string; quantity: number; price: number; variant: string | null }[];
}

export interface StoreSettings {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  city: string | null;
  businessType: string;
  whatsappNumber: string;
  currency: string;
  logoUrl: string | null;
  coverUrl?: string | null;
  mapsUrl: string | null;
  instagramUrl: string | null;
  isActive: boolean;
  boardColor: string;
  language: string;
  upiId: string | null;
  upiBusiness: boolean;
}

export interface StoreData extends StoreSettings {
  categories: Category[];
  products: Product[];
  // The latest 100; orderCount and orderValue cover all orders; today* covers non-cancelled orders today
  orders: Order[];
  orderCount: number;
  orderValue: number;
  todayCount: number;
  todayValue: number;
}
