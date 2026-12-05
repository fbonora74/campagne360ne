import { events } from "@/features/administration/demo-data";
import { PreferredDate } from "@/features/configuration/preference-display";

export const metadata = { title: "Agenda" };

import { applicationMode } from "@/features/persistence/mode";
import { requireProfile } from "@/features/auth/server";

export default async function AgendaPage() {
  if (applicationMode() === "supabase") {
    await requireProfile();
    return <section className="surface section-panel"><h1>Agenda</h1><p>Aucun registre disponible en base pour cette rubrique.</p></section>;
  }
  return (
    <>
      <header className="page-heading"><h1>Agenda</h1><p>Rendez-vous internes de démonstration, à l’heure de Paris.</p></header>
      <ul className="surface rows section-panel">
        {events.map((event) => (
          <li key={event.id}>
            <div><strong>{event.title}</strong><p>{event.place}</p></div>
            <PreferredDate value={event.startsAt} withTime />
          </li>
        ))}
      </ul>
    </>
  );
}
