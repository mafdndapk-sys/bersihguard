import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BersihGuard — Pemblokir Iklan Android",
    short_name: "BersihGuard",
    description:
      "Panduan Private DNS Android tanpa root, tes blokir iklan, dan kamus filter domain.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#0F172A",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
