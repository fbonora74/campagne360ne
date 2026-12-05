import type { MapSymbol } from "./model";

export function SymbolBadge({ symbol }: { symbol: MapSymbol }) {
  return (
    <span className="map-symbol" data-tone={symbol.tone} aria-hidden="true">
      {symbol.letter}
    </span>
  );
}

export function markerContent(symbols: readonly MapSymbol[]) {
  const group = document.createElement("span");
  group.className = "map-marker-symbols";
  group.setAttribute("aria-hidden", "true");
  for (const symbol of symbols) {
    const badge = document.createElement("span");
    badge.className = "map-symbol";
    badge.dataset.tone = symbol.tone;
    badge.textContent = symbol.letter;
    group.append(badge);
  }
  return group;
}
