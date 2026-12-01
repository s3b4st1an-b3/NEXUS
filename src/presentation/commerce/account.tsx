"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Film,
  Gamepad2,
  Heart,
  ReceiptText,
} from "lucide-react";
import { money } from "@/domain/catalog";
import type { Order, OrderStatus } from "@/domain/commerce";
import { catalog } from "@/infrastructure/data/catalog-repository";
import { Artwork } from "@/presentation/products/artwork";
import { ProductCard } from "@/presentation/products/product-card";
import { useCommerce } from "@/presentation/store";
import { CartItems, Totals } from "./components";

const date = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeZone: "America/Bogota",
}).format;

export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      <p>{text}</p>
      <Link className="button primary" href="/explorar/">
        Explorar el catálogo <ArrowRight size={17} />
      </Link>
    </div>
  );
}

export function Favorites() {
  const entries = useCommerce((state) => state.snapshot.favorites).flatMap(
    (slug) => catalog.find(slug) ?? [],
  );
  if (!entries.length)
    return (
      <Empty
        title="Aquí van tus favoritos."
        text="Guarda un título con el corazón para encontrarlo aquí."
      />
    );
  return (
    <div className="product-grid">
      {entries.map((product) => (
        <ProductCard key={product.slug} product={product} />
      ))}
    </div>
  );
}

export function Cart() {
  const items = useCommerce((state) => state.snapshot.cart);
  const empty = useCommerce((state) => state.empty);
  if (!items.length)
    return (
      <Empty
        title="Tu carrito está vacío."
        text="Explora NEXUS y agrega algo que quieras jugar o ver."
      />
    );
  return (
    <div className="commerce-layout">
      <div>
        <CartItems />
        <div className="cart-links">
          <Link className="arrow-link" href="/explorar/">
            Continuar comprando
          </Link>
          <button className="text-button" type="button" onClick={empty}>
            Vaciar carrito
          </button>
        </div>
      </div>
      <aside className="panel">
        <h2>Resumen</h2>
        <Totals allowCoupon />
        <Link className="button primary" href="/checkout/">
          Continuar a NEXUS Pay <ArrowRight size={17} />
        </Link>
      </aside>
    </div>
  );
}

export function statusClass(status: OrderStatus) {
  return status === "Aprobado"
    ? "approved"
    : status === "Pendiente"
      ? "pending"
      : "declined";
}

export function Receipt({ order }: { order: Order }) {
  return (
    <div className="receipt">
      <p className="eyebrow">
        <ReceiptText size={16} /> Comprobante demostrativo
      </p>
      <dl>
        {[
          ["Orden", order.id],
          ["Fecha", date(new Date(order.createdAt))],
          ["Método simulado", order.method],
          ["Total", money(order.total) + " COP"],
        ].map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <ul>
        {order.items.map((item) => (
          <li key={item}>{catalog.find(item)?.title ?? item}</li>
        ))}
      </ul>
    </div>
  );
}

export function Library() {
  const orders = useCommerce((state) => state.snapshot.orders);
  const [filter, setFilter] = useState("all");
  const [simulation, setSimulation] = useState("");
  const entries = orders
    .filter((order) => order.status === "Aprobado")
    .flatMap((order) =>
      order.items.flatMap((slug) => {
        const product = catalog.find(slug);
        return product ? [{ order, product }] : [];
      }),
    );
  const filters = [
    ["all", "Todos"],
    ["game", "Videojuegos"],
    ["movie", "Películas"],
    ["recent", "Adquiridos recientemente"],
  ];
  const filtered =
    filter === "recent"
      ? entries.slice(0, 6)
      : entries.filter(
          ({ product }) => filter === "all" || product.kind === filter,
        );
  if (!entries.length)
    return (
      <Empty
        title="Tu biblioteca aún está vacía."
        text="Los títulos aparecen aquí después de un pago de demostración aprobado."
      />
    );
  return (
    <>
      <div className="filter-tabs" aria-label="Filtrar biblioteca">
        {filters.map(([key, label]) => (
          <button
            type="button"
            key={key}
            aria-pressed={key === filter}
            className="button secondary"
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="simulation-status" role="status">
        {simulation}
      </p>
      {!filtered.length && (
        <p className="muted">Aún no tienes títulos de esta categoría.</p>
      )}
      <ul className="library-list">
        {filtered.map(({ order, product }) => (
          <li key={product.slug} className="panel library-item">
            <div className="line-art">
              <Artwork product={product} />
            </div>
            <div>
              <span className="status approved">Adquirido</span>
              <h2>
                <Link href={`/producto/${product.slug}/`}>{product.title}</Link>
              </h2>
              <p>
                {product.platforms.join(" · ") || product.edition} ·{" "}
                {date(new Date(order.createdAt))}
              </p>
              <details>
                <summary>Información de la orden</summary>
                <Receipt order={order} />
              </details>
            </div>
            <button
              type="button"
              className="button secondary"
              onClick={() =>
                setSimulation(`${product.title}: acceso simulado.`)
              }
            >
              {product.kind === "game" ? (
                <Gamepad2 size={17} />
              ) : (
                <Film size={17} />
              )}
              {product.kind === "game"
                ? "Simular instalación"
                : "Simular reproducción"}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Account() {
  const { orders, profile } = useCommerce((state) => state.snapshot);
  const update = useCommerce((state) => state.updateProfile);
  const [saved, setSaved] = useState(false);
  return (
    <div className="commerce-layout">
      <div>
        <form
          className="panel profile"
          onSubmit={(event) => {
            event.preventDefault();
            const name = new FormData(event.currentTarget).get("alias");
            update({
              name: String(name ?? "")
                .trim()
                .slice(0, 24),
            });
            setSaved(true);
          }}
        >
          <div className="profile-title">
            <span className="avatar" aria-hidden="true">
              {profile.avatar}
            </span>
            <div>
              <h2>{profile.name || "Perfil de demostración"}</h2>
              <p>Tus datos se guardan en este navegador.</p>
            </div>
          </div>
          <label>
            Nombre de usuario
            <input
              key={profile.name}
              name="alias"
              maxLength={24}
              defaultValue={profile.name}
              placeholder="Invitado NEXUS"
            />
          </label>
          <fieldset>
            <legend>Avatar</legend>
            <div className="filter-tabs">
              {["◈", "✦", "▦", "◎"].map((icon) => (
                <button
                  type="button"
                  className="button secondary"
                  key={icon}
                  aria-label={`Avatar ${icon}`}
                  aria-pressed={profile.avatar === icon}
                  onClick={() => update({ avatar: icon })}
                >
                  {icon}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="check-row">
            <input
              type="checkbox"
              checked={profile.motion}
              onChange={(event) => update({ motion: event.target.checked })}
            />{" "}
            Animaciones, mascota y reproducción automática
          </label>
          <fieldset>
            <legend>Mascota de NEXUS</legend>
            <label className="check-row">
              <input
                type="checkbox"
                checked={profile.mascot !== false}
                onChange={(event) => update({ mascot: event.target.checked })}
              />
              Mostrar a Gengar
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={Boolean(profile.mascotPaused)}
                onChange={(event) =>
                  update({ mascotPaused: event.target.checked })
                }
              />
              Pausar los movimientos de Gengar
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={profile.mascotDialogue !== false}
                onChange={(event) =>
                  update({ mascotDialogue: event.target.checked })
                }
              />
              Mostrar los diálogos de Gengar
            </label>
          </fieldset>
          <label className="check-row">
            <input
              type="checkbox"
              checked={profile.newsletter}
              onChange={(event) => update({ newsletter: event.target.checked })}
            />{" "}
            Suscripción de demostración
          </label>
          <button className="button primary">Guardar perfil</button>
          <p role="status">{saved ? "Perfil guardado." : ""}</p>
        </form>
        <div className="account-links">
          <Link className="button secondary" href="/biblioteca/">
            <BookOpen size={18} /> Biblioteca
          </Link>
          <Link className="button secondary" href="/favoritos/">
            <Heart size={18} /> Favoritos
          </Link>
        </div>
      </div>
      <section className="panel">
        <h2>Historial de pedidos</h2>
        {!orders.length ? (
          <p className="muted">Aún no hay pedidos en este navegador.</p>
        ) : (
          orders.map((order) => (
            <details key={order.id} className="order-row">
              <summary>
                {order.id}{" "}
                <span className={`status ${statusClass(order.status)}`}>
                  {order.status}
                </span>
              </summary>
              <Receipt order={order} />
            </details>
          ))
        )}
      </section>
    </div>
  );
}
