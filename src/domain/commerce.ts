import type { Product } from "./catalog";

export const methods = [
  "Tarjeta",
  "PSE",
  "Nequi",
  "Daviplata",
  "PayPal",
] as const;
export const statuses = [
  "Aprobado",
  "Rechazado",
  "Pendiente",
  "Cancelado",
] as const;
export type PaymentMethod = (typeof methods)[number];
export type OrderStatus = (typeof statuses)[number];

export interface Order {
  id: string;
  items: string[];
  total: number;
  createdAt: string;
  method: PaymentMethod;
  status: OrderStatus;
}

export interface CommerceState {
  cart: string[];
  favorites: string[];
  orders: Order[];
  coupon: string;
  profile: {
    name: string;
    avatar: string;
    motion: boolean;
    mascot?: boolean;
    mascotPaused?: boolean;
    mascotDialogue?: boolean;
    newsletter: boolean;
  };
}

export interface CommerceRepository {
  read(): CommerceState | null;
  write(state: CommerceState): boolean;
}

export const initialState: CommerceState = {
  cart: [],
  favorites: [],
  orders: [],
  coupon: "",
  profile: { name: "", avatar: "◈", motion: true, newsletter: false },
};

const couponRates: Readonly<Record<string, number>> = {
  NEXUS10: 10,
  PORTAL15: 15,
};

export function couponRate(code: string) {
  return Object.hasOwn(couponRates, code) ? couponRates[code] : 0;
}

export function quote(products: readonly Product[], coupon = "") {
  const subtotal = products.reduce(
    (total, product) => total + product.price,
    0,
  );
  const previous = products.reduce(
    (total, product) =>
      total + Math.max(product.price, product.previousPrice ?? 0),
    0,
  );
  const promo = Math.round((subtotal * couponRate(coupon)) / 100);
  return {
    subtotal,
    sale: previous - subtotal,
    promo,
    total: subtotal - promo,
    savings: previous - subtotal + promo,
  };
}

export function ownedItems(orders: readonly Order[]) {
  return new Set(
    orders
      .filter((order) => order.status === "Aprobado")
      .flatMap((order) => order.items),
  );
}
