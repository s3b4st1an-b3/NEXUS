import type { CSSProperties, ReactNode } from "react";
import styles from "./cinema-heading.module.css";
import { CinemaVolume } from "./cinema-volume";

const lamps = ["left", "center", "right"] as const;

export function CinemaHeading({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <header className={styles.heading}>
      <div className={styles.atmosphere} aria-hidden="true">
        {lamps.map((lamp) => (
          <div className={`${styles.lamp} ${styles[lamp]}`} key={lamp}>
            <span className={styles.beam} />
            <span className={styles.fixture}>
              <i data-light-source />
            </span>
          </div>
        ))}
        <CinemaVolume className={styles.volume} />
        <div className={styles.dust}>
          {Array.from({ length: 24 }, (_, index) => (
            <i
              key={index}
              style={
                {
                  "--x": `${6 + ((index * 37) % 88)}%`,
                  "--y": `${26 + ((index * 23) % 66)}%`,
                  "--delay": `-${index * 1.37}s`,
                  "--duration": `${9 + (index % 7)}s`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      </div>
      <div className={`wrap ${styles.copy}`}>
        {children}
        <div className="page-heading">
          <h1 id="page-title">{title}</h1>
          <p>{description}</p>
        </div>
      </div>
    </header>
  );
}
