import { validateProvider } from "./preferences";

export function environmentProvider() {
  return validateProvider({
    url: process.env.NEXT_PUBLIC_MAP_TILE_URL,
    attribution: process.env.NEXT_PUBLIC_MAP_ATTRIBUTION,
    attributionUrl: process.env.NEXT_PUBLIC_MAP_ATTRIBUTION_URL,
  });
}
