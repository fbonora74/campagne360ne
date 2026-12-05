# Campagne360NE

Application de gestion administrative interne. Le mode démonstration présente des exemples synthétiques. Le mode Supabase active les comptes sur invitation, les autorisations et la lecture du référentiel public Insee et IGN en base.

## Démarrage

Installer Git et **Node.js 26 LTS** avec npm. `.nvmrc` fixe la branche majeure pour les postes équipés de nvm et pour GitHub Actions. `engines.node` fixe la même branche pour l’installation et le futur hébergement. Sur Vercel, cette contrainte sélectionne Node.js 26 pour les builds et les fonctions. [Versions Node.js](https://nodejs.org/en/about/previous-releases) · [Prise en charge sur Vercel](https://vercel.com/changelog/node-js-26-lts-is-now-generally-available-on-vercel)

Depuis Windows PowerShell, dans le dépôt existant :

```powershell
Set-Location C:\Dev\Campagne360NE
node --version
npm.cmd ci
npm.cmd run dev
```

Ouvrir http://127.0.0.1:3000. La démonstration fonctionne sans fichier `.env.local`, sans Docker et sans compte externe.

Sous Linux, utiliser les mêmes commandes avec `npm` et `npx`. Les scripts Next.js chargent `config/next.env` avec l’API Node.js avant de lancer Next.js. Les processus enfants héritent alors de `NEXT_TELEMETRY_DISABLED=1`.

Sous Windows, arrêter les serveurs Next.js de ce dépôt avant de relancer `npm.cmd ci`. Un serveur en cours peut verrouiller le module natif SWC.

## Carte et référentiel

Ouvrir **Carte** pour parcourir les contours de la Haute-Savoie, sélectionner une commune et consulter les lieux fictifs. Ouvrir **Configuration** depuis le menu principal pour consulter le référentiel et enregistrer les réglages locaux. [Carte et préférences](docs/CARTOGRAPHY.md)

```powershell
npm.cmd run geo:import
```

Cette commande régénère l’extrait public inclus dans le projet à partir des sources officielles. Voir [les millésimes, les licences, la sélection des départements et la configuration des fonds](docs/GEOGRAPHY.md).

## Vérifications locales

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test:ci
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd run test:e2e
```

Playwright utilise la compilation de production et démarre son propre serveur sur le port 3100. Il vérifie la navigation sous Chromium sur ordinateur et à 360 px, les icônes du manifeste et le comportement hors connexion. Le workflow GitHub Actions exécute les mêmes vérifications sur Ubuntu.

Pour essayer le service worker et le manifeste dans le navigateur, lancer `npm.cmd run build` puis `npm.cmd run start` sur un port libre, après avoir arrêté le serveur de développement. Une fois la page contrôlée par le service worker, couper le réseau et recharger pour voir le message public de reconnexion.

## Architecture

- `src/app` contient les routes de l’App Router, l’habillage et le manifeste.
- `src/components` contient la navigation et l’enregistrement du service worker.
- `src/features/administration` contient les données de démonstration et la présentation des valeurs du référentiel.
- `public` contient les icônes provisoires et le service worker, qui ne stocke aucune réponse.
- `tests/unit` et `tests/e2e` couvrent les règles de démonstration et les parcours.

## Supabase local

Avec Docker Desktop démarré, utiliser le mode Supabase pour lire le référentiel depuis PostgreSQL/PostGIS :

```powershell
npm.cmd run supabase:start
npm.cmd run geo:import:db
npm.cmd run dev:supabase
```

Ouvrir http://127.0.0.1:3000 puis **Configuration → État technique**. Studio répond sur http://127.0.0.1:54323 et Mailpit sur http://127.0.0.1:54324. Pour vérifier ou arrêter la pile, utiliser `npm.cmd run supabase:status` ou `npm.cmd run supabase:stop`. Les volumes sont conservés.

La carte et les catalogues publics lisent la base. Pour ouvrir les écrans internes, demander un lien via **Compte** et le consulter dans Mailpit. [Créer le premier administrateur et inviter un compte](docs/USER_MANAGEMENT.md) · [Sessions et secrets](docs/AUTHENTICATION.md) · [Matrice des droits](docs/AUTHORIZATION.md)

Les tests supplémentaires se lancent avec `npm.cmd run test:db` puis, après `npm.cmd run build`, `npm.cmd run test:app:db` et `npm.cmd run test:auth`.

[Installation et variables Supabase](docs/SUPABASE.md) · [Migrations et sauvegarde](docs/DATABASE.md) · [Modèle relationnel](docs/DATA_MODEL.md) · [Préparation du futur hébergement](docs/DEPLOYMENT.md)

Le périmètre et les décisions sont suivis dans [la spécification](docs/SPEC.md), [les règles de sécurité](docs/SECURITY.md), [le système graphique](docs/DESIGN_SYSTEM.md) et [le journal de progression](docs/PROGRESS.md).

## Sources
- https://supabase.com/docs/guides/getting-started/quickstarts/nextjs
- https://geo.api.gouv.fr/decoupage-administratif
- https://guides.data.gouv.fr/guides/reutiliser-des-donnees/utiliser-les-api-geographiques/utiliser-lapi-decoupage-administratif
- https://www.cnil.fr/fr/les-fichiers-de-communication-politique
