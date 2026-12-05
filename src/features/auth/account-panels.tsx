import Link from "next/link";
import { changeAccount, logout, updateNickname } from "./actions";
import { roleNames } from "./model";
import type { Profile } from "./model";
import { requireProfile } from "./server";

export function AdministrationLinks({ admin }: { admin: boolean }) {
  return <nav className="surface configuration-nav" aria-label="Administration des comptes">
    {admin && <Link className="text-link" href="/administration">Comptes</Link>}
    <Link className="text-link" href="/administration/invitations">Invitations</Link>
    {admin && <Link className="text-link" href="/administration/autorisations">Autorisations administratives</Link>}
  </nav>;
}

export async function MyProfile({ state }: { state?: string }) {
  const { profile } = await requireProfile();
  return <>
    <header className="page-heading"><h1>Mon profil</h1><p>{roleNames[profile.role]}</p></header>
    <form action={updateNickname} className="surface section-panel map-settings configuration-form">
      <label htmlFor="profile-nickname">Pseudonyme</label>
      <input id="profile-nickname" name="nickname" defaultValue={profile.nickname} autoComplete="nickname" required maxLength={60} />
      <button className="primary-action" type="submit">Enregistrer le pseudonyme</button>
      {state === "enregistre" && <p role="status">Pseudonyme enregistré.</p>}
      {state === "erreur" && <p role="alert">Le pseudonyme n’a pas pu être enregistré.</p>}
    </form>
    {profile.role !== "member" && <AdministrationLinks admin={profile.role === "admin"} />}
    <form action={logout}><button className="text-link" type="submit">Se déconnecter</button></form>
    <Link href="/confidentialite" className="text-link">Information de confidentialité</Link>
  </>;
}

export async function Accounts({ state }: { state?: string }) {
  const { client, profile } = await requireProfile("admin");
  const { data, error } = await client.from("profiles").select("id,nickname,role,status").order("nickname").returns<Profile[]>();
  return <>
    <header className="page-heading"><h1>Gestion des comptes</h1></header>
    <AdministrationLinks admin />
    {state && <p role="status">{state === "enregistre" ? "Compte mis à jour. Sessions révoquées." : "Modification refusée."}</p>}
    {error && <p role="alert">La liste des comptes est indisponible.</p>}
    <ul className="surface section-panel rows">
      {data?.map((item) => <li key={item.id}>
        <div><strong>{item.nickname}</strong><p>{roleNames[item.role]} · {item.status === "active" ? "Actif" : "Suspendu"}</p></div>
        {item.id !== profile.id && <form action={changeAccount} className="map-settings">
          <input type="hidden" name="id" value={item.id} />
          <label htmlFor={`role-${item.id}`}>Rôle</label>
          <select id={`role-${item.id}`} name="role" defaultValue={item.role}>
            {Object.entries(roleNames).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
          </select>
          <label htmlFor={`status-${item.id}`}>Statut</label>
          <select id={`status-${item.id}`} name="status" defaultValue={item.status}><option value="active">Actif</option><option value="suspended">Suspendu</option></select>
          <button type="submit" className="primary-action">Enregistrer et révoquer les sessions</button>
        </form>}
      </li>)}
    </ul>
  </>;
}
