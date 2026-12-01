"use client";

import Link from "next/link";
import { ArrowRight, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { useState } from "react";
import { category, discount, money, type Product } from "@/domain/catalog";
import { ownedItems, quote } from "@/domain/commerce";
import { catalog } from "@/infrastructure/data/catalog-repository";
import { useCommerce } from "@/presentation/store";
import { Artwork } from "@/presentation/products/artwork";

export function Actions({
  product,
  detail = false,
}: {
  product: Product;
  detail?: boolean;
}) {
  const favorite = useCommerce((state) =>
    state.snapshot.favorites.includes(product.slug),
  );
  const inCart = useCommerce((state) =>
    state.snapshot.cart.includes(product.slug),
  );
  const owned = useCommerce((state) =>
    ownedItems(state.snapshot.orders).has(product.slug),
  );
  const { add, toggleFavorite, setDrawer } = useCommerce();
  return (
    <div className="product-actions">
      {owned ? (
        <Link href="/biblioteca/" className="button secondary">
          En tu biblioteca
        </Link>
      ) : (
        <button
          type="button"
          className={detail ? "button primary" : "icon-action"}
          aria-label={
            inCart
              ? `Ver carrito para ${product.title}`
              : `Agregar ${product.title} al carrito`
          }
          onClick={() => {
            if (add(product.slug)) setDrawer(true);
          }}
        >
          <ShoppingBag size={18} aria-hidden="true" />
          {detail && (inCart ? "Ver carrito" : "Agregar al carrito")}
        </button>
      )}
      <button
        type="button"
        className="icon-action favorite"
        aria-pressed={favorite}
        aria-label={`Favorito: ${product.title}`}
        onClick={() => toggleFavorite(product.slug)}
      >
        <Heart
          size={19}
          fill={favorite ? "currentColor" : "none"}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

export function Buy({ product }: { product: Product }) {
  const owned = useCommerce((state) =>
    ownedItems(state.snapshot.orders).has(product.slug),
  );
  const add = useCommerce((state) => state.add);
  return owned ? (
    <Link className="button primary" href="/biblioteca/">
      Abrir biblioteca
    </Link>
  ) : (
    <Link
      href="/checkout/"
      className="button primary"
      onClick={(event) => {
        if (!add(product.slug)) event.preventDefault();
      }}
    >
      Comprar ahora <ArrowRight size={18} aria-hidden="true" />
    </Link>
  );
}

export function Prices({ product }: { product: Product }) {
  const reduction = discount(product);
  return (
    <div className="prices">
      {reduction > 0 && <span className="discount">−{reduction}%</span>}
      {reduction > 0 && product.previousPrice && (
        <del>{money(product.previousPrice)}</del>
      )}
      <strong>{money(product.price)}</strong>
    </div>
  );
}

export function CartItems({
  compact = false,
  readOnly = false,
}: {
  compact?: boolean;
  readOnly?: boolean;
}) {
  const slugs = useCommerce((state) => state.snapshot.cart);
  const remove = useCommerce((state) => state.remove);
  const products = slugs.flatMap((slug) => catalog.find(slug) ?? []);
  if (!products.length) return <p className="muted">Tu carrito está vacío.</p>;
  return (
    <ul className={compact ? "cart-list compact" : "cart-list"}>
      {products.map((product) => (
        <li key={product.slug}>
          <Link
            href={`/producto/${product.slug}/`}
            className="line-art"
            aria-label={product.title}
          >
            <Artwork product={product} />
          </Link>
          <div>
            <span className="caption">{category(product)}</span>
            <Link href={`/producto/${product.slug}/`}>{product.title}</Link>
            <Prices product={product} />
          </div>
          {!readOnly && (
            <button
              type="button"
              className="icon-action"
              aria-label={`Quitar ${product.title}`}
              onClick={() => remove(product.slug)}
            >
              <Trash2 size={17} aria-hidden="true" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Totals({ allowCoupon = false }: { allowCoupon?: boolean }) {
  const { cart, coupon } = useCommerce((state) => state.snapshot);
  const apply = useCommerce((state) => state.applyCoupon);
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");
  const result = quote(
    cart.flatMap((slug) => catalog.find(slug) ?? []),
    coupon,
  );
  return (
    <div className="totals">
      {allowCoupon && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setMessage(
              apply(input)
                ? input.trim()
                  ? "Cupón aplicado."
                  : "Cupón eliminado."
                : "El cupón no es válido.",
            );
          }}
        >
          <label htmlFor="coupon">Cupón de demostración</label>
          <div className="field-row">
            <input
              id="coupon"
              maxLength={24}
              value={input}
              placeholder="NEXUS10"
              onChange={(event) => setInput(event.target.value)}
            />
            <button className="button secondary">Aplicar</button>
          </div>
          <p role="status">{message}</p>
          {coupon && (
            <button
              className="text-button"
              type="button"
              onClick={() => {
                apply("");
                setInput("");
                setMessage("Cupón eliminado.");
              }}
            >
              Quitar {coupon}
            </button>
          )}
        </form>
      )}
      <dl>
        <div>
          <dt>Subtotal</dt>
          <dd>{money(result.subtotal)}</dd>
        </div>
        {result.sale > 0 && (
          <div>
            <dt>Ahorro en ofertas</dt>
            <dd>{money(result.sale)}</dd>
          </div>
        )}
        {result.promo > 0 && (
          <div>
            <dt>Cupón {coupon}</dt>
            <dd>−{money(result.promo)}</dd>
          </div>
        )}
        <div className="total">
          <dt>Total demostrativo</dt>
          <dd>{money(result.total)} COP</dd>
        </div>
      </dl>
    </div>
  );
}
