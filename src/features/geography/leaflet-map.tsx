"use client";

import { divIcon, geoJSON, latLngBounds } from "leaflet";
import type { GeoJSON as LeafletGeoJSON, Marker as LeafletMarker } from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Layers, TileProvider } from "@/features/configuration/preferences";
import { GeoJSON, MapContainer, Marker, Popup, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { markerContent, SymbolBadge } from "./map-symbols";
import type { Boundary, GeographicPlace, Territory } from "./model";

export interface MapProps {
  boundary: Boundary | null;
  communes: Territory[];
  selected: Territory;
  places: readonly GeographicPlace[];
  focusedPlace: GeographicPlace | null;
  tiles: TileProvider | null;
  layers: Layers;
  labelZoom: number;
  onFallback: () => void;
  onSelect: (id: string) => void;
}

function Viewport({ boundary }: { boundary: Boundary | null }) {
  const map = useMap();
  useEffect(() => {
    if (boundary) {
      map.fitBounds(geoJSON(boundary).getBounds(), { padding: [24, 24], maxZoom: 13, animate: false });
    }
  }, [boundary, map]);
  return null;
}

function ZoomButtons() {
  const map = useMap();
  return (
    <div className="leaflet-top leaflet-left">
      <div className="leaflet-control map-zoom-controls">
        <button type="button" onClick={() => map.zoomIn()} aria-label="Zoom avant">+</button>
        <button type="button" onClick={() => map.zoomOut()} aria-label="Zoom arrière">−</button>
      </div>
    </div>
  );
}

function Communes({ communes, selectedId, onSelect, layers, labelZoom }: {
  communes: Territory[];
  selectedId: string;
  onSelect: MapProps["onSelect"];
  layers: Layers;
  labelZoom: number;
}) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  return communes.map((commune) => commune.geometry && (
    <CommuneLayer key={commune.id} commune={commune} geometry={commune.geometry}
      selected={commune.id === selectedId} showLabel={layers.communeNames}
      permanent={zoom >= labelZoom || commune.id === selectedId} showBoundaries={layers.boundaries} onSelect={onSelect} />
  ));
}

function CommuneLayer({ commune, geometry, selected, showLabel, permanent, showBoundaries, onSelect }: {
  commune: Territory;
  geometry: Boundary;
  selected: boolean;
  showLabel: boolean;
  permanent: boolean;
  showBoundaries: boolean;
  onSelect: MapProps["onSelect"];
}) {
  const layer = useRef<LeafletGeoJSON>(null);
  useEffect(() => {
    const path = layer.current?.getLayers()[0] as import("leaflet").Path | undefined;
    const element = path?.getElement();
    if (element) element.setAttribute("data-commune-code", commune.inseeCode ?? "");
  }, [commune.inseeCode]);

  return (
    <GeoJSON
      ref={layer}
      data={geometry}
      pathOptions={{
        stroke: showBoundaries,
        color: selected ? "var(--map-selected)" : "var(--map-line)",
        fillColor: selected ? "var(--accent)" : "var(--map-fill)",
        fillOpacity: showBoundaries ? (selected ? 0.6 : 0.23) : 0,
        weight: selected ? 3 : 1,
      }}
      eventHandlers={{ click: () => onSelect(commune.id) }}
    >
      {showLabel && <Tooltip key={permanent ? "permanent" : "hover"} permanent={permanent}
        direction="center" className="map-commune-label" opacity={1}>{commune.name}</Tooltip>}
    </GeoJSON>
  );
}

function PlaceMarker({ place, focused }: { place: GeographicPlace; focused: GeographicPlace | null }) {
  const marker = useRef<LeafletMarker>(null);
  const title = `${place.name} — ${place.symbols.map((item) => item.label).join(", ")}`;
  const icon = useMemo(() => divIcon({
    className: "map-place-marker",
    html: markerContent(place.symbols),
    iconSize: [Math.max(44, place.symbols.length * 22 + 12), 44],
  }), [place.symbols]);

  useEffect(() => {
    if (focused && marker.current) {
      marker.current.openPopup();
      marker.current.getElement()?.focus({ preventScroll: true });
    }
  }, [focused]);

  return (
    <Marker ref={marker} position={[place.coordinates[1], place.coordinates[0]]} icon={icon} title={title}>
      <Popup>
        <div className="map-popup">
          <strong>{place.name}</strong>
          <p>{place.description}</p>
          <ul>{place.symbols.map((symbol) => <li key={symbol.letter}><SymbolBadge symbol={symbol} /> {symbol.description}</li>)}</ul>
        </div>
      </Popup>
    </Marker>
  );
}

export default function LeafletMap({ boundary, communes, selected, places, focusedPlace, tiles, layers, labelZoom, onSelect, onFallback }: MapProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const bounds = useMemo(() => {
    const extent = latLngBounds([]);
    for (const commune of communes) {
      if (commune.geometry) extent.extend(geoJSON(commune.geometry).getBounds());
    }
    if (!extent.isValid() && boundary) extent.extend(geoJSON(boundary).getBounds());
    return extent.isValid() ? extent : null;
  }, [boundary, communes]);

  if (!bounds) return <p role="status" className="map-placeholder">Aucun contour communal disponible.</p>;

  return (
    <>
      {tiles && failedUrl === tiles.url && (
        <div className="map-message">
          <p role="status">Le fond cartographique n’a pas pu être chargé. Les contours restent disponibles.</p>
          <button type="button" className="text-link" onClick={() => {
            setFailedUrl(null);
            onFallback();
          }}>Utiliser les contours seuls</button>
        </div>
      )}
      <MapContainer bounds={bounds} className="map-canvas" zoomControl={false} scrollWheelZoom={false}
        maxZoom={18} attributionControl={false}>
        {tiles && <TileLayer key={tiles.url} url={tiles.url} eventHandlers={{ tileerror: () => setFailedUrl(tiles.url) }} />}
        <Viewport boundary={boundary} />
        {layers.boundaries && selected.kind !== "commune" && selected.geometry && (
          <GeoJSON key={selected.id} data={selected.geometry} interactive={false}
            pathOptions={{ color: "var(--map-selected)", fill: false, weight: 3, dashArray: "7 5" }} />
        )}
        {(layers.boundaries || layers.communeNames) && <Communes communes={communes} selectedId={selected.id}
          layers={layers} labelZoom={labelZoom} onSelect={onSelect} />}
        {places.map((place) => <PlaceMarker place={place}
          focused={focusedPlace?.id === place.id ? focusedPlace : null} key={place.id} />)}
        <ZoomButtons />
      </MapContainer>
      <p className="map-attribution">
        Contours © IGN · ADMIN EXPRESS COG. Libellés © Insee · COG. Carte Leaflet.
        {tiles && <> Fond cartographique · <a href={tiles.attributionUrl}>{tiles.attribution}</a>.</>}
      </p>
    </>
  );
}
