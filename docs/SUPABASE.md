# Installer et utiliser Supabase sous Windows

## Prérequis

Installer Git, Node.js 26 LTS, npm et Docker Desktop avec le moteur Linux. Démarrer Docker Desktop et vérifier que `docker version` affiche le serveur. PowerShell 5.1 est pris en charge. La CLI Supabase 3.5.0 est installée par npm depuis le verrou du projet. [Documentation Supabase](https://supabase.com/docs/guides/local-development/cli/getting-started)

```powershell
Set-Location C:\Dev\Campagne360NE
npm.cmd ci
npm.cmd run supabase:start
npm.cmd run supabase:status
npm.cmd run geo:import:db
npm.cmd run dev:supabase
```

L’adresse par défaut de Next.js est http://127.0.0.1:3000. `npm.cmd run dev:supabase -- --port 3225` utilise un autre port. Le lanceur récupère l’adresse locale et la clé publiable de la CLI sans les afficher. Pour le mode démonstration, lancer `npm.cmd run dev` avec `APP_DATA_MODE=demo` ou sans variable de mode. Ce mode utilise le référentiel public fourni et les exemples fictifs.

| Service | Adresse locale vérifiée |
| --- | --- |
| API Supabase, Auth et Storage via Kong | `http://127.0.0.1:54321` |
| PostgreSQL / PostGIS | `127.0.0.1:54322` |
| Supabase Studio | `http://127.0.0.1:54323` |
| Mailpit | `http://127.0.0.1:54324` |

PostgREST, GoTrue, Storage et Postgres Meta communiquent sur le réseau Docker. Realtime, Edge Runtime, Analytics, le pooler et Imgproxy sont désactivés pour cette phase. Le port 54320 est réservé aux commandes utilisant une base fantôme. Les inscriptions publiques et anonymes sont désactivées. Le bucket de photos est privé et attend les politiques fonctionnelles de la phase 3B.

Le contrôle Docker Desktop a montré que l’option de boucle locale du réseau Docker seule laissait les ports publiés sur toutes les interfaces. Le lanceur Windows compile dans `supabase/.temp` un adaptateur local qui ajoute explicitement `127.0.0.1` aux publications Docker effectuées par la CLI. Les quatre ports sont contrôlés après démarrage. Si leur liaison ne peut être confirmée, le lanceur arrête la pile du projet en gardant les volumes. Sur Linux, la configuration utilise le réseau Docker dédié. Le lanceur vérifie les ports dans les deux cas.

## Opérations locales

```powershell
npm.cmd run supabase:migrate
npm.cmd run geo:import:db
npm.cmd run test:db
npm.cmd run build
npm.cmd run test:app:db
npm.cmd run supabase:stop
```

Fermer Next.js avec Ctrl+C dans son terminal. Le script d’arrêt cible uniquement `campagne360ne-3a` et conserve ses volumes. Dans Studio, l’éditeur SQL local permet de consulter les tables et l’historique des migrations. Les vérifications d’API et de RLS doivent utiliser les rôles publics ou authentifiés prévus, car Studio est un outil d’administration locale.

## Variables de l’application

| Variable serveur | Valeur |
| --- | --- |
| `APP_DATA_MODE` | `demo` par défaut, `supabase` pour activer la base |
| `SUPABASE_URL` | URL HTTPS du service, ou HTTP en boucle locale |
| `SUPABASE_PUBLISHABLE_KEY` | Clé publiable ou ancienne clé `anon`, utilisée uniquement par l’adaptateur serveur |

Pour une configuration manuelle, placer les valeurs locales dans `.env.local`, ignoré par Git. Une erreur de configuration ou de connexion est affichée dans l’application et dans **Configuration → État technique**. [Sauvegarde et restauration](DATABASE.md)
