import { placeTypeLabels } from "@/features/administration/demo-data";
import { ReferenceBrowser } from "@/features/geography/reference-browser";
import { reference } from "@/features/geography/reference";
import { environmentProvider } from "./environment-provider";
import { GeneralForm, MapSettingsForm, ProviderForm } from "./preferences-forms";
import { sections } from "./sections";
import type { Section } from "./sections";

const territories = reference.territories.map((territory) => ({ ...territory, geometry: null }));
const catalog = { ...reference, territories };

export function SectionContent({ section }: { section: Section }) {
  let content;
  switch (section) {
    case "territoires":
    case "relations":
      content = (
        <>
          <p>COG {reference.vintage} · Départements {reference.departmentCodes.join(", ")}</p>
          <ReferenceBrowser reference={catalog} relationsOnly={section === "relations"} />
        </>
      );
      break;
    case "types-de-lieux":
      content = <dl className="surface section-panel rows">
        {Object.entries(placeTypeLabels).map(([code, label]) => <div key={code}><dt>{label}</dt><dd><code>{code}</code></dd></div>)}
      </dl>;
      break;
    case "carte":
      content = <MapSettingsForm departments={territories.filter(({ kind }) => kind === "department")} />;
      break;
    case "fond-de-carte":
      content = <ProviderForm environment={environmentProvider()} />;
      break;
    case "general":
      content = <GeneralForm />;
      break;
  }

  return (
    <section className="configuration-section">
      <h2>{sections[section]}</h2>
      {content}
    </section>
  );
}
