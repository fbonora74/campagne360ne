import { changeInvitation, invite } from "@/features/auth/actions";
import { AdministrationLinks } from "@/features/auth/account-panels";
import { roleNames } from "@/features/auth/model";
import type { Role } from "@/features/auth/model";
import { requireProfile } from "@/features/auth/server";

type Invitation = { id: string; nickname: string | null; role: Role; zone_id: string | null;
  status: "pending" | "accepted" | "cancelled" | "expired"; expires_at: string; can_resend: boolean };
const statuses = { pending: "En attente", accepted: "Acceptée", cancelled: "Annulée", expired: "Expirée" };
const messages: Record<string, string> = {
  envoye: "Invitation envoyée.",
  annule: "Invitation annulée.",
  distribution: "La distribution du lien a échoué. Vérifiez Mailpit et réessayez.",
  indisponible: "Invitation indisponible, déjà en attente ou quota atteint.",
  erreur: "Vérifiez les valeurs du formulaire.",
};

export default async function InvitationsPage({ searchParams }: { searchParams: Promise<{ etat?: string }> }) {
  const { client, profile } = await requireProfile("admin", "relay");
  const admin = profile.role === "admin";
  const { etat } = await searchParams;
  const [invites, zoneResult, assignment] = await Promise.all([
    client.rpc("list_invitations"),
    client.from("zones").select("id,name").eq("kind", "commune").order("name"),
    client.from("user_zones").select("zone_id").eq("user_id", profile.id),
  ]);
  const allowed = new Set(assignment.data?.map(({ zone_id }) => zone_id));
  const zones = zoneResult.data?.filter(({ id }) => admin || allowed.has(id)) ?? [];
  const zoneNames = new Map(zones.map(({ id, name }) => [id, name]));
  const recent = Array.isArray(invites.data) ? invites.data as Invitation[] : [];
  return <>
    <header className="page-heading"><h1>Gestion des invitations</h1></header>
    <AdministrationLinks admin={admin} />
    {etat && Object.hasOwn(messages, etat) && <p role="status">{messages[etat]}</p>}
    {admin || zones.length > 0 ? <form action={invite} className="surface section-panel map-settings configuration-form">
      <label htmlFor="invite-email">Adresse électronique</label>
      <input id="invite-email" name="email" type="email" autoComplete="email" required maxLength={254} />
      <label htmlFor="invite-nickname">Pseudonyme facultatif</label>
      <input id="invite-nickname" name="nickname" maxLength={60} />
      <label htmlFor="invite-role">Rôle</label>
      <select id="invite-role" name="role" defaultValue="member">{Object.entries(roleNames)
        .filter(([role]) => admin || role === "member").map(([role, label]) => <option key={role} value={role}>{label}</option>)}</select>
      <label htmlFor="invite-zone">Commune</label>
      <select id="invite-zone" name="zone" required={!admin} defaultValue="">
        <option value="">{admin ? "Sans commune" : "Sélectionner une commune"}</option>
        {zones.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
      <button className="primary-action" type="submit">Envoyer l’invitation</button>
    </form> : <p>Aucune commune ne vous est attribuée pour les invitations.</p>}
    <section className="surface section-panel"><h2>Invitations récentes</h2>
      {invites.error && <p role="alert">La liste des invitations est indisponible.</p>}
      <ul className="rows">{recent.map((item) => <li key={item.id}>
        <div><strong>{item.nickname ?? `Invitation ${item.id.slice(0, 8)}`}</strong>
          <p>{roleNames[item.role]} · {statuses[item.status]}{item.zone_id ? ` · ${zoneNames.get(item.zone_id) ?? "Commune attribuée"}` : ""}</p>
          <p>Expiration <time dateTime={item.expires_at}>{new Date(item.expires_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}</time></p>
        </div>
        {(item.can_resend || item.status === "pending") && <form action={changeInvitation} className="flex flex-wrap gap-3">
          <input type="hidden" name="id" value={item.id} />
          {item.can_resend && <button className="text-link" name="operation" value="resend">Renvoyer</button>}
          <button className="text-link" name="operation" value="cancel">Annuler</button>
        </form>}
      </li>)}</ul>
    </section>
  </>;
}
