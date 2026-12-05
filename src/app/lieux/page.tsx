import Link from "next/link";
import { places, placeTypeLabels } from "@/features/administration/demo-data";
import { PreferredDate } from "@/features/configuration/preference-display";

export const metadata = { title: "Lieux" };

import { applicationMode } from "@/features/persistence/mode";
import { requireProfile } from "@/features/auth/server";

export default async function PlacesPage() {
  if (applicationMode() === "supabase") {
    const { client } = await requireProfile();
    const { data, error } = await client.from("places").select("id,name,description").order("name");
    return <section className="surface section-panel"><h1>Lieux</h1>
      {error ? <p role="alert">La liste des lieux est indisponible.</p> :
        data?.length ? <ul className="rows">{data.map(({ id, name, description }) =>
          <li key={id}><div><strong>{name}</strong><p>{description}</p></div></li>)}</ul> : <p>Aucun lieu disponible.</p>}
    </section>;
  }
  return (
    <>
      <header className="page-heading">
        <h1>Lieux</h1><p>Référentiel des lieux fictifs et de leur état technique.</p>
        <div className="flex flex-wrap gap-x-4">
          <Link className="text-link" href="/signalements">Voir les signalements</Link>
          <Link className="text-link" href="/carte">Voir la carte</Link>
        </div>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {places.map((place) => (
          <li key={place.id} className="surface place-card">
            <p className="eyebrow">{placeTypeLabels[place.type]}</p>
            <h2>{place.name}</h2>
            <p>{place.zone}</p>
            <span className="status">{place.condition}</span>
            <p className="updated">Mis à jour le <PreferredDate value={place.updatedAt} /></p>
          </li>
        ))}
      </ul>
    </>
  );
}
