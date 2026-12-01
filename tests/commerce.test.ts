import assert from "node:assert/strict";
import test from "node:test";
import { checkout } from "@/application/checkout";
import { filterProducts } from "@/application/storefront";
import { initialState, ownedItems, quote, statuses } from "@/domain/commerce";
import { catalog } from "@/infrastructure/data/catalog-repository";
import { decodeCommerce } from "@/infrastructure/persistence/local-commerce";

const product = catalog.find("cyberpunk-2077")!;
const other = catalog.find("interstellar")!;
const attempt = {
  id: "NX-test",
  createdAt: "2026-11-30T20:08:00.000Z",
  method: "Nequi" as const,
  status: "Aprobado" as const,
  items: [product.slug],
};

test("quotes and discounts use integer COP", () => {
  assert.deepEqual(quote([product], "NEXUS10"), {
    subtotal: 89900,
    sale: 90000,
    promo: 8990,
    total: 80910,
    savings: 98990,
  });
  assert.equal(quote([product], "__proto__").total, 89900);
});

test("approval delivers one license per title, preserves concurrent additions and rejects duplicate attempts", () => {
  const state = {
    ...initialState,
    cart: [product.slug, other.slug],
    coupon: "PORTAL15",
  };
  const first = checkout(state, catalog, {
    ...attempt,
    items: [product.slug, product.slug],
  });
  assert.ok(first);
  assert.equal(first.order.total, 76415);
  assert.deepEqual(first.order.items, [product.slug]);
  assert.deepEqual(first.state.cart, [other.slug]);
  assert.deepEqual([...ownedItems(first.state.orders)], [product.slug]);
  assert.deepEqual(checkout(first.state, catalog, attempt), first);
  assert.equal(
    checkout({ ...first.state, cart: [product.slug] }, catalog, {
      ...attempt,
      id: "NX-new",
    }),
    null,
  );
});

test("unapproved outcomes persist orders but grant no license", () => {
  for (const status of statuses.filter((status) => status !== "Aprobado")) {
    const state = { ...initialState, cart: [product.slug] };
    const result = checkout(state, catalog, { ...attempt, status });
    assert.ok(result);
    assert.deepEqual(result.state.cart, state.cart);
    assert.equal(result.state.orders[0].status, status);
    assert.equal(ownedItems(result.state.orders).size, 0);
  }
});

test("invalid and stale cart entries do not create an order", () => {
  assert.equal(checkout(initialState, catalog, attempt), null);
  assert.equal(
    checkout({ ...initialState, cart: [product.slug] }, catalog, {
      ...attempt,
      items: [product.slug, "unknown"],
    }),
    null,
  );
});

test("versioned storage validates corrupted snapshots and deduplicates titles", () => {
  assert.equal(decodeCommerce("{"), null);
  assert.equal(
    decodeCommerce(JSON.stringify({ version: 2, ...initialState })),
    null,
  );
  const result = checkout(
    { ...initialState, cart: [product.slug] },
    catalog,
    attempt,
  )!;
  const valid = decodeCommerce(
    JSON.stringify({
      version: 1,
      ...result.state,
      favorites: [product.slug, product.slug],
    }),
  );
  assert.deepEqual(valid?.favorites, [product.slug]);
  assert.deepEqual(valid?.orders, [result.order]);
});

test("catalog search combines title, genre, discount and price", () => {
  const filters = new URLSearchParams({
    q: "cyberpunk",
    genero: "Ciencia ficción",
    precio: "100000",
    descuento: "1",
  });
  assert.deepEqual(
    filterProducts(catalog.all(), filters).map((item) => item.slug),
    [product.slug],
  );
  assert.equal(catalog.all().filter((item) => item.kind === "game").length, 40);
  assert.equal(
    catalog.all().filter((item) => item.kind === "movie").length,
    20,
  );
});
