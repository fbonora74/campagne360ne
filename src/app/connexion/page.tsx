import Link from "next/link";
import { requestLogin } from "@/features/auth/actions";
import { requireSupabaseMode } from "@/features/auth/server";

const messages: Record<string, string> = {
  envoye: "Si votre compte est actif, un lien de connexion a été demandé.",
  "lien-invalide": "Lien invalide, expiré, annulé ou déjà utilisé. Demandez un nouveau lien.",
  "session-expiree": "Votre session a expiré. Demandez un nouveau lien pour vous reconnecter.",
  deconnecte: "Vous êtes déconnecté.",
  adresse: "Pour la pile locale, saisissez une adresse électronique fictive se terminant par .invalid.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ etat?: string }> }) {
  requireSupabaseMode();
  const { etat } = await searchParams;
  return <>
    <header className="page-heading"><h1>Connexion</h1><p>Accès sur invitation, par lien envoyé à votre adresse électronique.</p></header>
    <form action={requestLogin} className="surface section-panel map-settings configuration-form">
      <label htmlFor="login-email">Adresse électronique</label>
      <input id="login-email" type="email" name="email" autoComplete="email" required maxLength={254} />
      <button className="primary-action" type="submit">Recevoir un lien</button>
      {etat && Object.hasOwn(messages, etat) && <p role="status">{messages[etat]}</p>}
    </form>
    <Link href="/confidentialite" className="text-link">Information de confidentialité</Link>
  </>;
}
