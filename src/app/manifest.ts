import type { MetadataRoute } from "next";
import tokens from "@/theme/tokens.json";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Campagne360NE",
    short_name: "Campagne360NE",
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: tokens.canvas,
    theme_color: tokens.rail,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
