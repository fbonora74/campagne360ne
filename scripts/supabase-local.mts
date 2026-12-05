import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { delimiter, resolve } from "node:path";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";

const root = fileURLToPath(new URL("../", import.meta.url));
const cli = resolve(root, "node_modules/supabase/dist/supabase.js");
const config = JSON.parse(readFileSync(resolve(root, "supabase/config.jsonc"), "utf8")) as {
  project_id: string; api: { port: number }; db: { port: number }; studio: { port: number }; local_smtp: { port: number };
};
const network = `${config.project_id}-loopback`;

function run(command: string, args: string[], allowFailure = false, env = process.env) {
  const result = spawnSync(command, args, { cwd: root, encoding: "utf8", windowsHide: true, maxBuffer: 8 * 1024 * 1024, env });
  if (result.error || (!allowFailure && result.status !== 0)) {
    const details = result.stderr?.trim().split("\n").slice(-5).join("\n");
    throw new Error(`${command === process.execPath ? "Supabase CLI" : command} a échoué.${details ? "\n" + details : ""}`);
  }
  return result;
}

function startEnvironment() {
  const windows = process.platform === "win32";
  const docker = (windows ? run("where.exe", ["docker.exe"]) : run("sh", ["-c", "command -v docker"]))
    .stdout.trim().split(/\r?\n/)[0];
  if (!existsSync(docker)) throw new Error("Exécutable Docker Desktop introuvable.");
  const temporary = resolve(root, "supabase/.temp");
  mkdirSync(temporary, { recursive: true });
  const directory = mkdtempSync(resolve(temporary, "loopback-"));
  const env = {
    ...process.env,
    CAMPAGNE_DOCKER_EXE: docker,
    CAMPAGNE_DOCKER_SOURCE: resolve(root, "scripts/docker-loopback.cs"),
    CAMPAGNE_DOCKER_SHIM: resolve(directory, "docker.exe"),
  };
  if (!windows) {
    writeFileSync(resolve(directory, "docker"), readFileSync(resolve(root, "scripts/docker-local.sh")), { mode: 0o700 });
    return { ...env, PATH: `${directory}${delimiter}${process.env.PATH ?? ""}` };
  }
  run("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command",
    "$ErrorActionPreference='Stop'; Add-Type -Path $env:CAMPAGNE_DOCKER_SOURCE -OutputAssembly $env:CAMPAGNE_DOCKER_SHIM -OutputType ConsoleApplication"],
  false, env);
  return { ...env, PATH: `${directory}${delimiter}${process.env.PATH ?? ""}` };
}

function assertAuthLogPrivacy() {
  const name = `supabase_auth_${config.project_id}`;
  const driver = run("docker", ["inspect", name, "--format", "{{.HostConfig.LogConfig.Type}}"]).stdout.trim();
  const auditSetting = run("docker", ["inspect", name, "--format",
    '{{range .Config.Env}}{{if eq . "GOTRUE_AUDIT_LOG_DISABLE_POSTGRES=true"}}true{{end}}{{end}}']).stdout.trim();
  if (driver !== "none" || auditSetting !== "true") {
    throw new Error("La configuration locale des journaux Auth n’a pas été appliquée. Redémarrez la pile avec les scripts du dépôt.");
  }
}

function assertPublishedPorts() {
  const ids = run("docker", ["ps", "--filter", `name=_${config.project_id}`, "--format", "{{.ID}}"]).stdout.trim().split(/\r?\n/).filter(Boolean);
  const ports = ids.flatMap((id) => {
    const raw = run("docker", ["inspect", id, "--format", "{{json .NetworkSettings.Ports}}"]).stdout;
    return Object.values(JSON.parse(raw) as Record<string, { HostIp: string; HostPort: string }[] | null>).flatMap((bindings) => bindings ?? []);
  });
  const safe = ports.every(({ HostIp }) => HostIp === "127.0.0.1" || HostIp === "::1");
  const expected = [config.api.port, config.db.port, config.studio.port, config.local_smtp.port];
  if (!safe || expected.some((port) => !ports.some(({ HostPort }) => Number(HostPort) === port))) {
    throw new Error("La publication des ports Supabase en boucle locale n’a pas pu être confirmée.");
  }
}

export function assertLocalDocker() {
  const context = process.env.DOCKER_CONTEXT;
  const current = () => run("docker", ["context", "inspect", ...(context ? [context] : []),
    "--format", "{{.Endpoints.docker.Host}}"]).stdout.trim();
  const address = context ? current() : process.env.DOCKER_HOST || current();
  if (!address.startsWith("npipe://") && !address.startsWith("unix://")) throw new Error("Un moteur Docker local est requis.");
}

export function localStatus() {
  assertLocalDocker();
  const result = run(process.execPath, [cli, "status", "--output", "json"]);
  const status = JSON.parse(result.stdout) as Record<string, string>;
  return status;
}

export function checkedLoopback(value: string | undefined, protocol: string, port: number) {
  if (!value) throw new Error("Démarrez Supabase avec npm run supabase:start.");
  const url = new URL(value);
  if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || Number(url.port) !== port || url.protocol !== protocol) {
    throw new Error("Adresse inattendue pour la pile Supabase locale.");
  }
  url.hostname = "127.0.0.1";
  return url;
}

export function localDatabaseUrl() {
  return checkedLoopback(localStatus().DB_URL, "postgresql:", config.db.port).href;
}

export function localApi() {
  const status = localStatus();
  const url = checkedLoopback(status.API_URL, "http:", config.api.port).origin;
  const key = status.PUBLISHABLE_KEY || status.ANON_KEY;
  if (!key) throw new Error("Clé publique locale indisponible.");
  return { url, key };
}

export function localAuthAdmin() {
  const status = localStatus();
  const url = checkedLoopback(status.API_URL, "http:", config.api.port).origin;
  const key = status.SECRET_KEY || status.SERVICE_ROLE_KEY;
  if (!key) throw new Error("Clé d’administration Auth locale indisponible.");
  return { url, key };
}

function printStatus() {
  localStatus();
  const containers = run("docker", ["ps", "--filter", `name=_${config.project_id}`, "--format", "{{.Names}} {{.Ports}}"]).stdout.trim();
  console.log(containers);
  console.log(`API http://127.0.0.1:${config.api.port} · PostgreSQL 127.0.0.1:${config.db.port}`);
  console.log(`Studio http://127.0.0.1:${config.studio.port} · Mailpit http://127.0.0.1:${config.local_smtp.port}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const action = process.argv[2];
  try {
    assertLocalDocker();
    if (action === "start") {
      const field = '{{index .Options "com.docker.network.bridge.host_binding_ipv4"}}';
      let info = run("docker", ["network", "inspect", network, "--format", field], true);
      if (info.status !== 0) {
        run("docker", ["network", "create", "--driver", "bridge", "--opt", "com.docker.network.bridge.host_binding_ipv4=127.0.0.1", network]);
        info = run("docker", ["network", "inspect", network, "--format", field]);
      }
      if (info.stdout.trim() !== "127.0.0.1") throw new Error("Le réseau Docker local doit publier les ports sur 127.0.0.1.");
      console.log("Démarrage de Supabase local. Le premier lancement télécharge les images Docker.");
      try {
        run(process.execPath, [cli, "start", "--network-id", network, "--exclude", "imgproxy"], false, startEnvironment());
        assertPublishedPorts();
        assertAuthLogPrivacy();
      } catch (error) {
        run(process.execPath, [cli, "stop", "--project-id", config.project_id], true);
        throw error;
      }
      printStatus();
    } else if (action === "stop") {
      run(process.execPath, [cli, "stop", "--project-id", config.project_id]);
      console.log("Supabase arrêté. Les volumes locaux sont conservés.");
    } else if (action === "status") {
      assertPublishedPorts();
      assertAuthLogPrivacy();
      printStatus();
    } else if (action === "migrate") {
      localStatus();
      run(process.execPath, [cli, "migration", "up"]);
      console.log("Migrations locales à jour.");
    } else {
      throw new Error("Action locale inconnue.");
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Échec de la commande locale.");
    process.exitCode = 1;
  }
}
