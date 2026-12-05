import Link from "next/link";
import { applicationMode } from "@/features/persistence/mode";
import { accounts, places, reports, reportStatusLabels } from "@/features/administration/demo-data";

export default function HomePage() {
  if (applicationMode() === "supabase") return <section className="hero">
    <h1>Tableau de bord</h1>
    <p>Consultez le référentiel public. Les données internes nécessitent une authentification.</p>
    <Link href="/carte" className="underline">Ouvrir la carte</Link>
  </section>;
  const unresolvedReports = reports.filter((report) => report.status !== "resolved");
  const totals = [
    { href: "/lieux", label: "Lieux de référence", total: places.length },
    { href: "/signalements", label: "Signalements à traiter", total: unresolvedReports.length },
    { href: "/compte", label: "Comptes actifs", total: accounts.filter((account) => account.active).length },
  ];

  return (
    <>
      <header className="hero">
        <p className="eyebrow">Gestion administrative</p>
        <h1>Tableau de bord</h1>
        <p>Consultez les lieux, les rendez-vous et les signalements de cet espace fictif.</p>
      </header>
      <section aria-label="Indicateurs" className="grid gap-3 sm:grid-cols-3">
        {totals.map(({ href, label, total }) => (
          <Link className="metric surface" key={href} href={href}>
            <span className="metric-number">{total}</span>
            <span>{label}</span>
            <span className="metric-arrow" aria-hidden="true">↗</span>
          </Link>
        ))}
      </section>
      <section className="surface section-panel" aria-labelledby="report-title">
        <div className="section-heading">
          <h2 id="report-title">Signalements à traiter</h2>
          <Link className="text-link" href="/signalements">Tous les signalements</Link>
        </div>
        <ul className="rows">
          {unresolvedReports.map((report) => (
            <li key={report.id}>
              <div>
                <strong>{report.title}</strong>
                <p>{places.find((place) => place.id === report.placeId)?.name}</p>
              </div>
              <span className="status">{reportStatusLabels[report.status]}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
