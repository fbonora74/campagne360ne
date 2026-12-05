import { redirect } from "next/navigation";
import { activate } from "@/features/auth/actions";
import { identity, requireSupabaseMode } from "@/features/auth/server";

export default async function ActivationPage({ searchParams }: { searchParams: Promise<{ etat?: string }> }) {
  requireSupabaseMode();
  const current = await identity();
  if (!current) redirect("/connexion");
  const { data: suggested } = await current.client.rpc("pending_activation");
  if (typeof suggested !== "string") redirect("/connexion?etat=lien-invalide");
  const { etat } = await searchParams;
  return <>
    <header className="page-heading"><h1>Activation du compte</h1><p>Votre adresse est vérifiée. Choisissez un pseudonyme.</p></header>
    <form className="surface section-panel map-settings configuration-form" action={activate}>
      <label htmlFor="activation-nickname">Pseudonyme</label>
      <input id="activation-nickname" name="nickname" autoComplete="nickname" defaultValue={suggested} maxLength={60} required />
      <button className="primary-action" type="submit">Activer mon compte</button>
      {etat === "pseudonyme" && <p role="alert">Saisissez un pseudonyme de 1 à 60 caractères.</p>}
    </form>
  </>;
}
