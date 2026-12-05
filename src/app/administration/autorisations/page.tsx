import { changeZone } from "@/features/auth/actions";
import { AdministrationLinks } from "@/features/auth/account-panels";
import { requireProfile } from "@/features/auth/server";

export default async function PermissionsPage({ searchParams }: { searchParams: Promise<{ etat?: string }> }) {
  const { client } = await requireProfile("admin");
  const { etat } = await searchParams;
  const [users, zones, assignments] = await Promise.all([
    client.from("profiles").select("id,nickname").in("role", ["relay", "member"]).order("nickname"),
    client.from("zones").select("id,name").eq("kind", "commune").order("name"),
    client.from("user_zones").select("user_id,zone_id"),
  ]);
  const names = new Map(users.data?.map(({ id, nickname }) => [id, nickname]));
  const zoneNames = new Map(zones.data?.map(({ id, name }) => [id, name]));
  return <>
    <header className="page-heading"><h1>Autorisations administratives</h1><p>Attribuez les communes autorisées pour chaque compte.</p></header>
    <AdministrationLinks admin />
    {etat && <p role="status">{etat === "enregistre" ? "Autorisation mise à jour." : "Modification refusée."}</p>}
    {users.data?.length ? <form action={changeZone} className="surface section-panel map-settings configuration-form">
      <label htmlFor="grant-user">Compte</label>
      <select id="grant-user" name="user" required>{users.data.map(({ id, nickname }) => <option key={id} value={id}>{nickname}</option>)}</select>
      <label htmlFor="grant-zone">Commune</label>
      <select id="grant-zone" name="zone" required>{zones.data?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select>
      <button className="primary-action" type="submit">Attribuer la commune</button>
    </form> : <p>Aucun compte relais ou standard à configurer.</p>}
    <section className="surface section-panel"><h2>Communes attribuées</h2>
      <ul className="rows">{assignments.data?.map(({ user_id, zone_id }) => <li key={`${user_id}-${zone_id}`}>
        <span>{names.get(user_id) ?? "Compte"} · {zoneNames.get(zone_id) ?? "Territoire"}</span>
        <form action={changeZone}>
          <input type="hidden" name="user" value={user_id} /><input type="hidden" name="zone" value={zone_id} />
          <button name="operation" value="revoke" className="text-link">Retirer</button>
        </form>
      </li>)}</ul>
    </section>
  </>;
}
