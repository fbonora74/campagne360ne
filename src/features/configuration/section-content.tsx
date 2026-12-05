import { ReferenceBrowser } from "@/features/geography/reference-browser";
import { applicationMode } from "@/features/persistence/mode";
import { readGeography, readPlaceTypes, readTechnicalStatus } from "@/features/persistence/repository";
import { DataUnavailable } from "@/features/persistence/status-panels";
import { environmentProvider } from "./environment-provider";
import { GeneralForm, MapSettingsForm, ProviderForm } from "./preferences-forms";
import { sections } from "./sections";
import type { Section } from "./sections";

async function TechnicalStatus() {
  const status = await readTechnicalStatus();
  return <section className="surface section-panel">
    <dl className="rows">
      <div><dt>Mode</dt><dd>{applicationMode() === "demo" ? "Démonstration" : "Supabase"}</dd></div>
      <div><dt>Connexion Supabase</dt><dd>{status.connection}</dd></div>
      <div><dt>Migrations</dt><dd>{status.migration}</dd></div>
      <div><dt>Millésime</dt><dd>{status.vintage ?? "Indisponible"}</dd></div>
      <div><dt>Territoires officiels</dt><dd>{status.territoryCount ?? "Indisponible"}</dd></div>
      <div><dt>Dernier import</dt><dd>{status.importedAt
        ? <time dateTime={status.importedAt}>{new Intl.DateTimeFormat("fr-FR", {
          timeZone: "Europe/Paris", dateStyle: "long", timeStyle: "short",
        }).format(new Date(status.importedAt))}</time>
        : "Aucun import en base"}</dd></div>
    </dl>
    {"error" in status && <p role="alert">{status.error}</p>}
  </section>;
}

export async function SectionContent({ section }: { section: Section }) {
  const loadGeography = section === "territoires" || section === "relations" || section === "carte";
  const geography = loadGeography ? await readGeography().catch((error: unknown) => ({ error })) : null;
  const types = section === "types-de-lieux" ? await readPlaceTypes().catch((error: unknown) => ({ error })) : null;
  let content;
  switch (section) {
    case "territoires":
    case "relations": {
      if (!geography || "error" in geography) {
        content = <DataUnavailable error={geography?.error} />;
        break;
      }
      const territories = geography.territories.map((territory) => ({ ...territory, geometry: null }));
      const catalog = { ...geography, territories };
      content = (
        <>
          <p>COG {geography.vintage} · Départements {geography.departmentCodes.join(", ")}</p>
          <ReferenceBrowser reference={catalog} relationsOnly={section === "relations"} />
        </>
      );
      break;
    }
    case "types-de-lieux": {
      if (!types || "error" in types) {
        content = <DataUnavailable error={types?.error} />;
        break;
      }
      content = <dl className="surface section-panel rows">
        {types.map(({ code, label }) => <div key={code}><dt>{label}</dt><dd><code>{code}</code></dd></div>)}
      </dl>;
      break;
    }
    case "carte":
      content = geography && !("error" in geography)
        ? <MapSettingsForm departments={geography.territories.filter(({ kind }) => kind === "department")
          .map(({ id, name }) => ({ id, name }))} />
        : <DataUnavailable error={geography?.error} />;
      break;
    case "fond-de-carte":
      content = <ProviderForm environment={environmentProvider()} />;
      break;
    case "general":
      content = <GeneralForm />;
      break;
    case "technique":
      content = <TechnicalStatus />;
      break;
  }

  return (
    <section className="configuration-section">
      <h2>{sections[section]}</h2>
      {["carte", "fond-de-carte", "general"].includes(section) && applicationMode() === "supabase" && (
        <p>Ce formulaire règle l’affichage dans votre navigateur. Les réglages partagés nécessitent un administrateur authentifié.</p>
      )}
      {content}
    </section>
  );
}
