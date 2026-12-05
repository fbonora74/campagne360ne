import { environmentProvider } from "@/features/configuration/environment-provider";
import { MapExplorer } from "@/features/geography/map-explorer";
import { geographicPlaces, mapSymbols } from "@/features/geography/reference";
import { applicationMode } from "@/features/persistence/mode";
import { readGeography } from "@/features/persistence/repository";
import { DataUnavailable } from "@/features/persistence/status-panels";
import "leaflet/dist/leaflet.css";

export const metadata = { title: "Carte" };

export default async function MapPage() {
  const tiles = environmentProvider();
  const invalidTiles = Boolean(process.env.NEXT_PUBLIC_MAP_TILE_URL ||
    process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || process.env.NEXT_PUBLIC_MAP_ATTRIBUTION_URL) && !tiles;

  const demo = applicationMode() === "demo";
  let reference;
  try {
    reference = await readGeography();
  } catch (error) {
    return <><h1>Carte des territoires</h1><DataUnavailable error={error} /></>;
  }
  return (
    <>
      <header className="page-heading">
        <h1>Carte des territoires</h1>
        <p>Consultez les contours administratifs. Millésime {reference.vintage}.</p>
      </header>
      {invalidTiles && <p role="status">Le fond serveur est indisponible. Vérifiez le modèle XYZ HTTPS et le lien d’attribution.</p>}
      <MapExplorer reference={reference} places={demo ? geographicPlaces : []}
        legend={demo ? Object.values(mapSymbols) : []} tiles={tiles} demo={demo} />
    </>
  );
}
