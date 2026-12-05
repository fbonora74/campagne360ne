import Link from "next/link";
import { places, placeTypeLabels } from "@/features/administration/demo-data";
import { PreferredDate } from "@/features/configuration/preference-display";

export const metadata = { title: "Lieux" };

export default function PlacesPage() {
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
