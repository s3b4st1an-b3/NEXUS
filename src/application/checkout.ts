import type { CatalogRepository } from "@/domain/catalog";
import {
  ownedItems,
  quote,
  type CommerceState,
  type Order,
  type OrderStatus,
  type PaymentMethod,
} from "@/domain/commerce";

export function checkout(
  state: CommerceState,
  catalog: CatalogRepository,
  attempt: {
    id: string;
    createdAt: string;
    method: PaymentMethod;
    status: OrderStatus;
    items: string[];
  },
): { order: Order; state: CommerceState } | null {
  const existing = state.orders.find((order) => order.id === attempt.id);
  if (existing) return { order: existing, state };
  const owned = ownedItems(state.orders);
  const products = [...new Set(attempt.items)]
    .filter((slug) => state.cart.includes(slug) && !owned.has(slug))
    .flatMap((slug) => catalog.find(slug) ?? []);
  if (products.length !== new Set(attempt.items).size || products.length === 0)
    return null;
  const items = products.map((product) => product.slug);
  const order: Order = {
    id: attempt.id,
    createdAt: attempt.createdAt,
    method: attempt.method,
    status: attempt.status,
    items,
    total: quote(products, state.coupon).total,
  };
  const cart =
    attempt.status === "Aprobado"
      ? state.cart.filter((slug) => !items.includes(slug))
      : state.cart;
  return {
    order,
    state: {
      ...state,
      orders: [order, ...state.orders],
      cart,
      coupon: cart.length ? state.coupon : "",
    },
  };
}
