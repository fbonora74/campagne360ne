import Link from "next/link";

export default function AccessDeniedPage() {
  return <section className="surface section-panel">
    <h1>Accès refusé</h1>
    <p>Cette section exige un compte actif et l’autorisation correspondante.</p>
    <Link className="text-link" href="/compte">Retour au compte</Link>
  </section>;
}
