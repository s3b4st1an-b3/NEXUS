import Link from "next/link";

export default function NotFound() {
  return (
    <section className="wrap inner-page">
      <p className="eyebrow">Error 404</p>
      <h1>Fuera del mapa.</h1>
      <p>La página que buscas no está en este universo.</p>
      <Link className="button primary" href="/">
        Volver a NEXUS
      </Link>
    </section>
  );
}
