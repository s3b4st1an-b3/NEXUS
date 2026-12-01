import type { Metadata } from "next";
import "@fontsource/jersey-10/latin.css";
import "@fontsource-variable/geist";
import "./globals.css";
import { Shell } from "@/presentation/shell";
import { existsSync } from "node:fs";
import { join } from "node:path";

export const metadata: Metadata = {
  title: { default: "NEXUS — Beyond Gaming", template: "%s | NEXUS" },
  description:
    "Descubre videojuegos y películas digitales en NEXUS, una experiencia de compra de demostración.",
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: "NEXUS",
    title: "NEXUS — Beyond Gaming",
    description: "Videojuegos y películas digitales. Tienda de demostración.",
  },
  icons: { icon: "/nexus.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const hasVideo = existsSync(
    join(process.cwd(), "public", "videos", "nexus.mp4"),
  );
  return (
    <html lang="es-CO">
      <body>
        <Shell hasVideo={hasVideo}>{children}</Shell>
      </body>
    </html>
  );
}
