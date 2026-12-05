import Link from "next/link";
import { notFound } from "next/navigation";
import { accounts, canPreviewAdministration, demoAccount, roleLabels } from "@/features/administration/demo-data";

export const metadata = { title: "Administration" };

import { applicationMode } from "@/features/persistence/mode";
import { Accounts } from "@/features/auth/account-panels";

export default async function AdministrationPage({ searchParams }: { searchParams: Promise<{ etat?: string }> }) {
  if (applicationMode() === "supabase") return <Accounts state={(await searchParams).etat} />;
  if (!canPreviewAdministration(demoAccount.role)) notFound();

  return (
    <>
      <header className="page-heading"><h1>Administration</h1><p>Consultation des comptes fictifs.</p>
        <Link className="text-link" href="/configuration">Configuration</Link>
      </header>
      <section className="surface section-panel" aria-labelledby="accounts-title">
        <h2 id="accounts-title">Comptes</h2>
        <ul className="rows">
          {accounts.map((account) => (
            <li key={account.id}>
              <div><strong>{account.alias}</strong><p>{roleLabels[account.role]}</p></div>
              <span className="status">{account.active ? "Actif" : "Suspendu"}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
