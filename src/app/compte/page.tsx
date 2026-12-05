import Link from "next/link";
import { canPreviewAdministration, demoAccount, roleLabels } from "@/features/administration/demo-data";

export const metadata = { title: "Compte" };

import { applicationMode } from "@/features/persistence/mode";
import { MyProfile } from "@/features/auth/account-panels";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ etat?: string }> }) {
  if (applicationMode() === "supabase") return <MyProfile state={(await searchParams).etat} />;
  return (
    <>
      <header className="page-heading"><h1>Compte</h1><p>Profil fictif utilisé pour parcourir la démonstration.</p></header>
      <section className="surface section-panel" aria-labelledby="profile-title">
        <h2 id="profile-title">{demoAccount.alias}</h2>
        <dl className="rows">
          <div><dt>Rôle</dt><dd>{roleLabels[demoAccount.role]}</dd></div>
          <div><dt>Statut</dt><dd>{demoAccount.active ? "Actif" : "Suspendu"}</dd></div>
        </dl>
        {canPreviewAdministration(demoAccount.role) && (
          <div className="flex flex-wrap items-center gap-x-4">
            <Link className="primary-action" href="/administration">Voir l’administration</Link>
            <Link className="text-link" href="/configuration">Configuration</Link>
          </div>
        )}
      </section>
    </>
  );
}
