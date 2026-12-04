import { existsSync } from "node:fs";
import { ArcadeEntry } from "@/presentation/arcade/arcade-entry";
export const metadata = { title: "Ghost Survivor · Ascension" };
export default function PlayPage(){ return <main><ArcadeEntry qr={existsSync("public/images/branding/ghost-survivor-qr.png")} android={existsSync("public/ghost-android/release.json")} /></main>; }
