import styles from "./gengar-loader.module.css";

export function GengarLoader({ label = "Cargando…" }: { label?: string }) {
  return (
    <div className={styles.loader} role="status">
      <span className={styles.portal} aria-hidden="true">
        <span />
      </span>
      <span>{label}</span>
    </div>
  );
}
