import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { emailAddress, nickname } from "../src/features/auth/model.ts";
import { localAuthAdmin, localDatabaseUrl } from "./supabase-local.mts";

async function bootstrap() {
  const email = emailAddress(process.env.CAMPAGNE_BOOTSTRAP_EMAIL);
  const alias = nickname(process.env.CAMPAGNE_BOOTSTRAP_NICKNAME);
  if (!email.endsWith(".invalid") || !alias) throw new Error("Indiquez une adresse fictive en .invalid et un pseudonyme.");
  const config = localAuthAdmin();
  const auth = createClient(config.url, config.key, { auth: { autoRefreshToken: false, persistSession: false } });
  const db = new pg.Client({ connectionString: localDatabaseUrl(), connectionTimeoutMillis: 5000 });
  await db.connect();
  try {
    await db.query("begin");
    await db.query("select pg_advisory_xact_lock(59221402)");
    const found = await db.query("select 1 from public.profiles where role='admin' and status='active'");
    if (found.rowCount) throw new Error("Un administrateur actif existe déjà.");
    const { data, error } = await auth.auth.admin.createUser({ email, email_confirm: true });
    if (error || !data.user) throw new Error("Création Auth refusée. Vérifiez que cette adresse fictive est libre.");
    await db.query("insert into public.profiles(id,nickname,role) values($1,$2,'admin')", [data.user.id, alias]);
    await db.query("commit");
    console.log("Administrateur local créé. Demandez un lien sur la page Connexion.");
  } catch (error) {
    await db.query("rollback");
    throw error;
  } finally {
    await db.end();
  }
}

await bootstrap().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Initialisation refusée.");
  process.exitCode = 1;
});
