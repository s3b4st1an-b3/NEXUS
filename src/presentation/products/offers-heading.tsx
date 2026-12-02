import Image from "next/image";
import { OffersCelebration } from "./celebration/offers-celebration";
import styles from "./offers-heading.module.css";

export function OffersHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <header className={`page-heading ${styles.heading}`}>
      <OffersCelebration />
      <div className={styles.scene}>
        <div className={styles.art} aria-hidden="true">
          <Image
            src="/images/branding/godzilla-offers.webp"
            alt=""
            fill
            sizes="(max-width: 767px) 75vw, 78vw"
            preload
          />
        </div>
        <div className={styles.beam} aria-hidden="true" />
        <h1 id="page-title" className={styles.title}>
          <span className="sr-only">{title}</span>
          <span className={styles.fracture} aria-hidden="true">
            <span>{title}</span>
            <span>{title}</span>
          </span>
          <span className={styles.impact} aria-hidden="true" />
        </h1>
      </div>
      <p>{description}</p>
    </header>
  );
}
