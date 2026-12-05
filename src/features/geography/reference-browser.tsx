"use client";

import { useState } from "react";
import { searchTerritories, territoryLabels } from "./model";
import type { GeographicReference } from "./model";

const relationLabels = {
  administrative_parent: "Rattachement administratif",
  canton_membership: "Appartenance au canton (Insee)",
  canton_overlap: "Recouvrement cartographique avec un canton (IGN)",
  sector_membership: "Rattachement à un secteur",
};

export function ReferenceBrowser({ reference, relationsOnly }: { reference: GeographicReference; relationsOnly: boolean }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [relationKind, setRelationKind] = useState("");
  const results = searchTerritories(reference.territories, query).filter((territory) => !kind || territory.kind === kind);
  const selected = results.find((territory) => territory.id === selectedId);
  const related = selected ? reference.relations.filter(({ territoryId, relatedId }) =>
    selected.id === territoryId || selected.id === relatedId,
  ) : [];
  const visibleRelations = related.filter(({ kind }) => !relationKind || kind === relationKind);
  const byId = new Map(reference.territories.map((territory) => [territory.id, territory]));

  return (
    <div className="map-layout">
      <section className="surface section-panel map-settings" aria-label="Recherche dans le référentiel">
        <label htmlFor="reference-query">Rechercher un territoire</label>
        <input id="reference-query" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
        <label htmlFor="reference-type">Type de territoire</label>
        <select id="reference-type" value={kind} onChange={(event) => setKind(event.target.value)}>
          <option value="">Tous les types</option>
          {Object.entries(territoryLabels).map(([type, label]) => <option value={type} key={type}>{label}</option>)}
        </select>
        <p role="status">{results.length} résultat{results.length === 1 ? "" : "s"}</p>
        <ul className="configuration-list" aria-label="Territoires trouvés">
          {results.map((territory) => <li key={territory.id}>
            <button type="button" className="text-link" aria-pressed={territory.id === selected?.id}
              onClick={() => setSelectedId(territory.id)}>
              {territory.name}{territory.inseeCode && <> · {territory.inseeCode}</>}
            </button>
          </li>)}
        </ul>
      </section>
      <section className="surface section-panel map-settings" aria-label="Fiche du territoire">
        {selected ? (
          <>
            <h2>{selected.name}</h2>
            <dl className="rows">
              <div><dt>Type</dt><dd>{territoryLabels[selected.kind]}</dd></div>
              <div><dt>Code INSEE</dt><dd>{selected.inseeCode ?? "Sans code officiel"}</dd></div>
            </dl>
            {relationsOnly && <>
              <label htmlFor="relation-kind">Nature de la relation</label>
              <select id="relation-kind" value={relationKind} onChange={(event) => setRelationKind(event.target.value)}>
                <option value="">Toutes les relations</option>
                {Object.entries(relationLabels).map(([code, label]) => <option value={code} key={code}>{label}</option>)}
              </select>
            </>}
            <h3 className="font-semibold">Relations territoriales</h3>
            {visibleRelations.length ? <ul className="rows configuration-list">
              {visibleRelations.map((relation) => {
                const isOutgoing = relation.territoryId === selected.id;
                const territory = byId.get(isOutgoing ? relation.relatedId : relation.territoryId);
                return (
                  <li key={`${relation.territoryId}:${relation.relatedId}:${relation.kind}`}>
                    <div><strong>{territory?.name}</strong>
                      <p>{relationLabels[relation.kind]} · {isOutgoing ? "Vers le territoire" : "Depuis le territoire"}</p>
                    </div>
                  </li>
                );
              })}
            </ul> : <p>Aucune relation correspondante dans le périmètre importé.</p>}
          </>
        ) : <p>Sélectionnez un territoire pour consulter sa fiche et ses relations.</p>}
      </section>
    </div>
  );
}
