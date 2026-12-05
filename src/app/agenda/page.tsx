import { events } from "@/features/administration/demo-data";
import { PreferredDate } from "@/features/configuration/preference-display";

export const metadata = { title: "Agenda" };

export default function AgendaPage() {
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
