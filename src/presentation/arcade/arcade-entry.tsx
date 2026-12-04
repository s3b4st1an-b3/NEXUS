"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "./arcade.module.css";

export function ArcadeEntry({ home = false, qr = false, android = false }: { home?: boolean; qr?: boolean; android?: boolean }) {
  const [platform, setPlatform] = useState("computer");
  const [download, setDownload] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const ua=navigator.userAgent;
    setPlatform(/android/i.test(ua)?"android":/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1)?"apple":"computer");
  }, []);
  async function getApk() {
    if(busy)return;
    setBusy(true);setDownload("Preparando descarga…");
    try {
      const manifest=await fetch("/ghost-android/release.json",{cache:"no-store"});
      if(!manifest.ok)throw Error();
      const {parts,sha256,bytes}=await manifest.json() as {parts:string[];sha256:string;bytes:number};
      const blocks:ArrayBuffer[]=[];let total=0;
      for (const part of parts) {
        const response=await fetch("/ghost-android/"+encodeURIComponent(part));
        if(!response.ok)throw Error();
        const block=await response.arrayBuffer();blocks.push(block);total+=block.byteLength;
        setDownload("Descargando · "+Math.floor(100*total/bytes)+" %");
      }
      const blob=new Blob(blocks,{type:"application/vnd.android.package-archive"});
      const digest=await crypto.subtle.digest("SHA-256",await blob.arrayBuffer());
      if(blob.size!==bytes||Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("")!==sha256)throw Error();
      const url=URL.createObjectURL(blob);const link=document.createElement("a");
      link.href=url;link.download="NEXUS-Ghost-Survivor-Ascension.apk";document.body.append(link);link.click();link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),120000);setDownload("APK verificado. Revisa tus descargas.");
    }catch{setDownload("La descarga se interrumpió. Puedes reintentar.");}finally{setBusy(false);}
  }
  async function reloadGame() {
    try {
      if ("serviceWorker" in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations
          .filter(registration => new URL(registration.scope).pathname === "/ghost-survivor/")
          .map(registration => registration.unregister()));
      }
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.filter(key => key.startsWith("ghost-")).map(key => caches.delete(key)));
      }
    } finally {
      window.location.assign("/ghost-survivor/index.html?recargar=" + Date.now());
    }
  }
  return <section className={styles.stage} aria-label="NEXUS Arcade">
    <div className={styles.art} aria-hidden="true"><div className={styles.portal}/><div className={styles.ghost}/></div>
    <div className={styles.content}><p className={styles.tag}>NEXUS ARCADE <span>◆</span> ASCENSION 3.0</p>
    {home?<h2>GHOST<br/>SURVIVOR.</h2>:<h1>GHOST<br/>SURVIVOR.</h1>}
    <p>Guía a Gengar a través de seis dimensiones. Reúne cristales, evoluciona tus poderes y desafía al Emperador del Vacío.</p>
    <div className={styles.actions}><a href="/ghost-survivor/index.html" className={styles.play}>▶ Jugar ahora</a>{home&&<Link href="/play/">Cómo jugar ↗</Link>}</div>
    {android && (
      <div className={styles.actions} id="descarga-android">
        <button disabled={busy} onClick={getApk}>Descargar APK para Android</button>
        <small role="status">{download}</small>
      </div>
    )}
    <div className={styles.meta}>Creado por Sebastian Bedoya Valencia</div>
    {!home&&<div className={styles.guide}><strong>{platform==="apple"?"Jugar en iPhone o iPad":platform==="android"?"Jugar en Android":"Jugar en computador"}</strong><p>{platform==="computer"?"Muévete con WASD o las flechas. Cambia las teclas y poderes en Ajustes.":platform==="android"?"Abre el juego en horizontal o descarga el APK firmado. Android puede pedir permiso para instalarlo desde tu navegador.":"Abre el juego en horizontal en Safari. Desde el juego, pulsa Compartir y Añadir a la pantalla de inicio."}</p><details><summary>Instalación y otras plataformas</summary><p>En iPhone, añade el juego abierto a la pantalla de inicio desde Safari. En Android y computador puedes instalarlo desde el menú de un navegador compatible. Espera a que se complete la primera carga con conexión para jugar sin internet. El progreso se guarda en cada dispositivo.</p><button type="button" onClick={reloadGame}>Recargar el juego si se queda en el inicio</button></details></div>}</div>
    {qr&&<figure className={styles.qr}><img src="/images/branding/ghost-survivor-qr.png" width="120" height="120" alt="Código QR de acceso a NEXUS Ghost Survivor"/><figcaption>Escanea para jugar</figcaption></figure>}
  </section>;
}
