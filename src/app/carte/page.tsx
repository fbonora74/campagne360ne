import { environmentProvider } from "@/features/configuration/environment-provider";
import { MapExplorer } from "@/features/geography/map-explorer";
import { geographicPlaces, mapSymbols, reference } from "@/features/geography/reference";
import "leaflet/dist/leaflet.css";

export const metadata = { title: "Carte" };

export default function MapPage() {
  const tiles = environmentProvider();
  const invalidTiles = Boolean(process.env.NEXT_PUBLIC_MAP_TILE_URL ||
    process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || process.env.NEXT_PUBLIC_MAP_ATTRIBUTION_URL) && !tiles;

  return (
    <>
      <header className="page-heading">
        <h1>Carte des territoires</h1>
        <p>Consultez les contours administratifs et les lieux fictifs. Millésime {reference.vintage}.</p>
      </header>
      {invalidTiles && <p role="status">Le fond serveur est indisponible. Vérifiez le modèle XYZ HTTPS et le lien d’attribution.</p>}
      <MapExplorer reference={reference} places={geographicPlaces} legend={Object.values(mapSymbols)} tiles={tiles} />
    </>
  );
}
