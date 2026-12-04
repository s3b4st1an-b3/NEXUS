import Image from "next/image";
import Link from "next/link";
import { ArrowDownToLine, ArrowUpRight, Gamepad2 } from "lucide-react";
import styles from "./arcade-invite.module.css";

export function ArcadeInvite() {
  return (
    <section className={styles.invite} aria-labelledby="arcade-invite-title">
      <div>
        <p className={styles.game}>
          <Gamepad2 size={16} aria-hidden="true" /> NEXUS · GHOST SURVIVOR
        </p>
        <h2 id="arcade-invite-title">Llévate NEXUS al bolsillo.</h2>
        <p className={styles.description}>
          ¿Cuánto aguantas en la oscuridad? Escanea un código o abre el juego
          desde aquí.
        </p>
      </div>
      <div className={styles.codes}>
        {/* Flutter is a separate static app and needs a full navigation. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className={styles.code} href="/ghost-survivor/index.html">
          <Image
            src="/images/branding/ghost-survivor-qr.png"
            width={144}
            height={144}
            alt=""
          />
          <span>
            Jugar en navegador <ArrowUpRight size={15} aria-hidden="true" />
          </span>
        </a>
        <Link className={styles.code} href="/play/#descarga-android">
          <Image
            src="/images/branding/ghost-survivor-android-qr.png"
            width={144}
            height={144}
            alt=""
          />
          <span>
            Descargar APK · Android{" "}
            <ArrowDownToLine size={15} aria-hidden="true" />
          </span>
        </Link>
      </div>
    </section>
  );
}
