import { places, reports, reportStatusLabels } from "@/features/administration/demo-data";

export const metadata = { title: "Signalements techniques" };

export default function ReportsPage() {
  return (
    <>
      <header className="page-heading"><h1>Signalements techniques</h1><p>Suivi des interventions sur les lieux de démonstration.</p></header>
      <ul className="surface rows section-panel">
        {reports.map((report) => (
          <li key={report.id}>
            <div>
              <strong>{report.title}</strong>
              <p>{places.find((place) => place.id === report.placeId)?.name}</p>
              <p>{report.description}</p>
            </div>
            <span className="status">{reportStatusLabels[report.status]}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
