"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionCookie } from "./config";
import { deliveryClient, deliverInvitation, digest, sendLink } from "./delivery";
import { emailAddress, nickname, validId, validRole } from "./model";
import { requireProfile, requireSupabaseMode, sessionClient } from "./server";

export async function requestLogin(form: FormData) {
  requireSupabaseMode();
  const email = emailAddress(form.get("email"));
  if (!email.endsWith(".invalid")) redirect("/connexion?etat=adresse");
  try {
    const service = deliveryClient();
    const { data: allowed } = await service.rpc("allow_email_login", { p_email: email, p_bucket: "local" });
    if (allowed) {
      const { data, error } = await service.auth.admin.generateLink({ type: "magiclink", email });
      if (!error && data.properties?.hashed_token) {
        await sendLink(email, data.properties.hashed_token, "magiclink");
      }
    }
  } catch {
    // Reply consistently to avoid disclosing whether an account exists.
  }
  redirect("/connexion?etat=envoye");
}

export async function verifyEmailLink(form: FormData) {
  requireSupabaseMode();
  const token = form.get("token");
  const type = form.get("type");
  const invitation = form.get("invitation");
  if (typeof token !== "string" || !/^[a-zA-Z0-9_-]{20,180}$/.test(token) ||
    (type !== "invite" && type !== "magiclink") || (invitation && !validId(invitation)) ||
    (type === "invite" && !invitation)) redirect("/connexion?etat=lien-invalide");
  const client = await sessionClient(true);
  if (!client) redirect("/connexion?etat=lien-invalide");
  const proof = digest(token);
  let service = null;
  try {
    service = invitation ? deliveryClient() : null;
  } catch {
    redirect("/connexion?etat=lien-invalide");
  }
  if (service) {
    const { data: open } = await service.rpc("invitation_open", { p_id: invitation, p_proof: proof });
    if (!open) redirect("/connexion?etat=lien-invalide");
  }
  const { data, error } = await client.auth.verifyOtp({ token_hash: token, type });
  if (error || !data.session || !data.user) redirect("/connexion?etat=lien-invalide");
  if (service) {
    const payload = JSON.parse(Buffer.from(data.session.access_token.split(".")[1], "base64url").toString("utf8")) as { session_id?: string };
    const { data: verified } = await service.rpc("verify_invitation_session", {
      p_id: invitation, p_proof: proof, p_user: data.user.id, p_session: payload.session_id,
    });
    if (!verified) {
      await client.auth.signOut({ scope: "local" });
      redirect("/connexion?etat=lien-invalide");
    }
    redirect("/activation");
  }
  const { data: profile } = await client.from("profiles").select("id").eq("id", data.user.id).maybeSingle();
  if (!profile) {
    await client.auth.signOut({ scope: "local" });
    redirect("/acces-refuse");
  }
  redirect("/compte");
}

export async function activate(form: FormData) {
  requireSupabaseMode();
  const client = await sessionClient();
  if (!client) redirect("/connexion");
  const value = nickname(form.get("nickname"));
  if (!value) redirect("/activation?etat=pseudonyme");
  const { data, error } = await client.rpc("activate_invitation", { p_nickname: value });
  if (error || !data) redirect("/connexion?etat=lien-invalide");
  redirect("/compte");
}

export async function logout() {
  requireSupabaseMode();
  const client = await sessionClient(true);
  try {
    if (client) await client.auth.signOut({ scope: "local" });
  } catch {
    // Drop the browser session even if Auth cannot be reached.
  } finally {
    const jar = await cookies();
    for (const { name } of jar.getAll()) {
      if (name === sessionCookie || name.startsWith(sessionCookie + ".")) jar.delete(name);
    }
  }
  redirect("/connexion?etat=deconnecte");
}

export async function updateNickname(form: FormData) {
  const { client, profile } = await requireProfile();
  const value = nickname(form.get("nickname"));
  if (!value) redirect("/compte?etat=erreur");
  const { error } = await client.from("profiles").update({ nickname: value }).eq("id", profile.id);
  if (error) redirect("/compte?etat=erreur");
  revalidatePath("/compte");
  redirect("/compte?etat=enregistre");
}

export async function invite(form: FormData) {
  const { client } = await requireProfile("admin", "relay");
  const email = emailAddress(form.get("email"));
  const role = form.get("role");
  const zone = form.get("zone");
  if (!email.endsWith(".invalid") || !validRole(role) || (zone && !validId(zone))) redirect("/administration/invitations?etat=erreur");
  const { data: id, error } = await client.rpc("reserve_invitation", {
    p_digest: digest(email), p_nickname: nickname(form.get("nickname")), p_role: role, p_zone: zone || null,
  });
  if (error || !validId(id)) redirect("/administration/invitations?etat=indisponible");
  try {
    await deliverInvitation(id, 1, email);
  } catch {
    redirect("/administration/invitations?etat=distribution");
  }
  redirect("/administration/invitations?etat=envoye");
}

export async function changeInvitation(form: FormData) {
  const { client } = await requireProfile("admin", "relay");
  const id = form.get("id");
  const resend = form.get("operation") === "resend";
  if (!validId(id)) redirect("/administration/invitations?etat=erreur");
  const { data: generation, error } = await client.rpc("change_invitation", { p_id: id, p_resend: resend });
  if (error || typeof generation !== "number") redirect("/administration/invitations?etat=indisponible");
  if (resend) {
    try {
      await deliverInvitation(id, generation);
    } catch {
      redirect("/administration/invitations?etat=distribution");
    }
  }
  redirect(`/administration/invitations?etat=${resend ? "envoye" : "annule"}`);
}

export async function changeAccount(form: FormData) {
  const { client } = await requireProfile("admin");
  const id = form.get("id");
  const role = form.get("role");
  const status = form.get("status");
  if (!validId(id) || !validRole(role) || (status !== "active" && status !== "suspended")) redirect("/administration?etat=erreur");
  const { data, error } = await client.rpc("manage_profile", { p_user: id, p_role: role, p_status: status });
  redirect(`/administration?etat=${data && !error ? "enregistre" : "erreur"}`);
}

export async function changeZone(form: FormData) {
  const { client } = await requireProfile("admin");
  const user = form.get("user");
  const zone = form.get("zone");
  if (!validId(user) || !validId(zone)) redirect("/administration/autorisations?etat=erreur");
  const { error } = await client.rpc("manage_user_zone", { p_user: user, p_zone: zone, p_grant: form.get("operation") !== "revoke" });
  redirect(`/administration/autorisations?etat=${error ? "erreur" : "enregistre"}`);
}
