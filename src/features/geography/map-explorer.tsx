"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { usePreferences } from "@/features/configuration/local-preferences";
import { layerLabels, resolveProvider } from "@/features/configuration/preferences";
import type { Layer, Layers, ProviderChoice } from "@/features/configuration/preferences";
import { placesWithinTerritory, searchTerritories, scopedTerritoryIds, territoryLabels } from "./model";
import type { GeographicPlace, GeographicReference } from "./model";
import { SymbolBadge } from "./map-symbols";
import type { MapProps } from "./leaflet-map";

const LeafletMap = dynamic(() => import("./leaflet-map"), {
  ssr: false,
  loading: () => <p role="status" className="map-placeholder">Chargement de la carte…</p>,
});

export function MapExplorer({ reference, places, legend, tiles, demo }: {
  reference: GeographicReference;
  places: readonly GeographicPlace[];
  legend: readonly import("./model").MapSymbol[];
  tiles: MapProps["tiles"];
  demo: boolean;
}) {
  const preferences = usePreferences();
  const departments = reference.territories.filter(({ kind }) => kind === "department");
  const initial = departments.find(({ id }) => id === preferences.map.territoryId) ?? departments[0] ?? reference.territories[0];
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [focusedPlace, setFocusedPlace] = useState<GeographicPlace | null>(null);
  const [layerOverrides, setLayerOverrides] = useState<Partial<Layers>>({});
  const [providerOverride, setProviderOverride] = useState<ProviderChoice | null>(null);
  const layers = { ...preferences.map.layers, ...layerOverrides };
  const providerChoice = providerOverride ?? preferences.background.choice;
  const availableChoice = (providerChoice === "environment" && !tiles)
    || (providerChoice === "custom" && !preferences.background.custom) ? "vector" : providerChoice;
  const activeProvider = resolveProvider({ ...preferences.background, choice: availableChoice }, tiles);
  const communes = useMemo(() => reference.territories.filter((territory) => territory.kind === "commune"), [reference]);
  const selected = reference.territories.find(({ id }) => id === selectedId) ?? initial;
  const results = search.trim() ? searchTerritories(communes, search) : [];
  const scope = useMemo(() => scopedTerritoryIds(reference, selected.id), [reference, selected.id]);
  const scopePlaces = layers.places ? placesWithinTerritory(places, scope, selected.geometry) : [];
  const scopeCommunes = communes.filter((commune) => scope.has(commune.id));
  const viewCommunes = selected.kind === "commune" ? communes : scopeCommunes;
  const focusBoundary = useMemo(() => {
    if (selected.geometry) return selected.geometry;
    const coordinates = communes.filter(({ id }) => scope.has(id)).flatMap(({ geometry }) => {
      if (!geometry) return [];
      return geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    });
    return coordinates.length ? { type: "MultiPolygon" as const, coordinates } : null;
  }, [communes, scope, selected.geometry]);

  function select(id: string) {
    setSelectedId(id);
    setFocusedPlace(null);
    setSearch("");
  }

  return (
    <div className="map-layout">
      <section className="surface section-panel map-settings" aria-label="Sélection du territoire">
        <label htmlFor="territory-select">Territoire</label>
        <select id="territory-select" value={selected.id} onChange={(event) => select(event.target.value)}>
          {selected.kind === "commune" && <option value={selected.id}>{selected.name} · Commune</option>}
          {reference.territories.filter(({ kind }) => kind !== "commune").map((territory) => (
            <option value={territory.id} key={territory.id}>{territory.name} · {territoryLabels[territory.kind]}</option>
          ))}
        </select>
        <label htmlFor="commune-search">Rechercher une commune</label>
        <input id="commune-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)}
          placeholder="Nom ou code INSEE" />
        {search.trim() && (results.length ? (
          <ul className="map-search-results" aria-label="Communes trouvées">
            {results.slice(0, 12).map((territory) => (
              <li key={territory.id}><button className="text-link" type="button" onClick={() => select(territory.id)}>
                {territory.name} · {territory.inseeCode}
              </button></li>
            ))}
            {results.length > 12 && <li>Précisez la recherche pour afficher les autres résultats.</li>}
          </ul>
        ) : <p role="status">Aucune commune trouvée.</p>)}
        <p role="status" className="map-selection">Sélection · <strong>{selected.name}</strong></p>
        <p>{territoryLabels[selected.kind]} · {selected.inseeCode ? `INSEE ${selected.inseeCode}` : "Sans code INSEE"} · COG {reference.vintage}</p>
        <h2>{demo ? "Lieux fictifs" : "Lieux internes"}</h2>
        {scopePlaces.length ? <ul>
          {scopePlaces.map((place) => <li key={place.id}>
            <button type="button" className="text-link" onClick={() => {
              setSelectedId(place.territoryId);
              setFocusedPlace({ ...place });
            }}>{place.name}</button>
          </li>)}
        </ul> : <p>{!demo ? "Authentification requise pour consulter les lieux." :
          layers.places ? "Aucun lieu fictif dans ce territoire." : "Couche des lieux masquée."}</p>}
      </section>
      <section className="surface map-panel" aria-label="Carte interactive">
        <div className="section-panel map-settings map-layer-settings">
          <label htmlFor="active-background">Fond de carte</label>
          <select id="active-background" value={availableChoice} onChange={(event) => {
            setProviderOverride(event.target.value as ProviderChoice);
          }}>
            <option value="vector">Contours seuls</option>
            {tiles && <option value="environment">Fond serveur</option>}
            {preferences.background.custom && <option value="custom">Fond personnalisé</option>}
          </select>
          <fieldset className="layer-options">
            <legend>Visibilité des couches</legend>
            {(Object.entries(layerLabels) as [Layer, string][]).map(([layer, label]) => (
              <label key={layer}><input type="checkbox" checked={layers[layer]}
                onChange={(event) => setLayerOverrides({ ...layerOverrides, [layer]: event.target.checked })} /> {label}</label>
            ))}
          </fieldset>
        </div>
        <LeafletMap boundary={focusBoundary} communes={viewCommunes} selected={selected}
          places={scopePlaces} focusedPlace={focusedPlace} tiles={activeProvider} onSelect={select}
          layers={layers} labelZoom={preferences.map.labelZoom} onFallback={() => setProviderOverride("vector")} />
        <div className="section-panel map-legend">
          <h2>Légende</h2>
          <ul>
            <li><span className="map-line-sample" aria-hidden="true" /> Contour communal</li>
            <li><span className="map-line-sample map-line-selected" aria-hidden="true" /> Territoire sélectionné</li>
            {legend.map((symbol) => <li key={symbol.letter}><SymbolBadge symbol={symbol} /> {symbol.label}</li>)}
          </ul>
        </div>
      </section>
    </div>
  );
}
