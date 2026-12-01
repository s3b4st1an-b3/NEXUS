import Link from "next/link";
import { Actions, Prices } from "@/presentation/commerce/components";
import { category, discount, type Product } from "@/domain/catalog";
import { Artwork } from "./artwork";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article
      className="product-card"
      data-mascot-react={
        discount(product)
          ? "happy"
          : product.kind === "movie"
            ? "popcorn"
            : "surprised"
      }
    >
      <Link
        href={`/producto/${product.slug}/`}
        className="card-art"
        aria-label={`Ver detalles de ${product.title}`}
      >
        <Artwork product={product} />
      </Link>
      <div className="card-copy">
        <p className="caption">
          {category(product)} · {product.genres[0]}
          {product.kind === "movie" && product.released
            ? ` · ${product.released}`
            : ""}
        </p>
        <h3>
          <Link href={`/producto/${product.slug}/`}>{product.title}</Link>
        </h3>
        <p className="card-platform">
          {product.platforms[0] ?? product.edition}
        </p>
        <Prices product={product} />
        <Actions product={product} />
      </div>
    </article>
  );
}
