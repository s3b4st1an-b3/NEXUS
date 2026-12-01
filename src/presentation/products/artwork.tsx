import Image from "next/image";
import { Film, Gamepad2 } from "lucide-react";
import type { Product } from "@/domain/catalog";

export function Artwork({
  product,
  wide = false,
  eager = false,
}: {
  product: Product;
  wide?: boolean;
  eager?: boolean;
}) {
  const src = wide ? (product.banner ?? product.cover) : product.cover;
  if (!src)
    return (
      <div
        className="art-missing"
        aria-label={`Arte oficial no disponible para ${product.title}`}
      >
        {product.kind === "game" ? (
          <Gamepad2 aria-hidden="true" />
        ) : (
          <Film aria-hidden="true" />
        )}
        <span>Arte no disponible</span>
      </div>
    );
  return (
    <Image
      src={src}
      fill
      sizes={
        wide
          ? "(max-width: 800px) 100vw, 1400px"
          : "(max-width: 630px) 46vw, (max-width: 1050px) 27vw, 240px"
      }
      alt=""
      loading={eager ? "eager" : "lazy"}
    />
  );
}
