# Suivi du projet Campagne360NE

## Phase 3B — Authentification et comptes

Les migrations incrémentales `20261205000300_auth_accounts.sql` et `20261205000400_auth_revocation.sql` ont été appliquées aux volumes existants. La Haute-Savoie conserve 299 territoires. Les profils, les rattachements, les invitations et les quotas d’envoi sont en base. Les rôles et les sessions sont vérifiés dans les routes serveur et les politiques de données.

Le parcours d’invitation, de confirmation du lien, d’activation et de connexion a été vérifié avec Mailpit et des adresses en `.invalid`. Les écrans de profil, d’administration et de confidentialité provisoire utilisent le thème du projet. Les tests ont confirmé le refus des écritures en dehors du périmètre, de la modification du profil d’autrui et de l’auto-promotion. Un ancien jeton perd l’accès aux données après suspension du compte. Le renouvellement, la déconnexion et le repli public de la PWA hors connexion ont été exercés.

| Vérification locale | Résultat |
| --- | --- |
| Lint, TypeScript et compilation de production | Réussis |
| Vitest et Playwright | 11 tests unitaires et 16 tests navigateur réussis |
| PostgreSQL / RLS et HTTP Supabase | 3 tests de base et 2 tests HTTP réussis |
| Parcours Auth intégré | Réussi sous Chromium à 360 px avec les trois rôles et de vrais messages Mailpit |
| Démarrage Windows | `npm.cmd run dev:supabase -- --port 3232` répond en HTTP 200 sur l’accueil, la connexion, la confidentialité, la carte et l’état technique. Connexion et déconnexion du premier administrateur vérifiées. |
| Intégrité du référentiel | 299 territoires maintenus, import rejoué sans effet |
| Journaux Auth | Aucun nouvel audit PostgreSQL pendant le parcours après désactivation de la collecte. Le conteneur GoTrue utilise le pilote `none`. La capture Next.js du parcours de développement ne contient ni adresse, ni valeur de jeton, ni clé d’administration. |

Le contrôle initial avait relevé des adresses synthétiques dans les journaux GoTrue. La pile a été redémarrée avec une configuration locale qui désactive ces journaux et la persistance de l’audit Auth. Les anciennes données de test déjà en base n’ont pas été purgées. Le transport SMTP et la MFA administrateur restent des prérequis d’ouverture en production. L’exécution GitHub Actions distante reste à faire.

[Authentification locale](AUTHENTICATION.md) · [Matrice des autorisations](AUTHORIZATION.md) · [Gestion des utilisateurs](USER_MANAGEMENT.md)

## Phase 3A — Persistance locale

La CLI Supabase 3.5.0 pilote PostgreSQL 17.12, PostGIS 3.3, Auth, Storage, PostgREST, Kong, Studio, Postgres Meta et Mailpit via Docker. Les migrations locales `20261205000100` et `20261205000200` installent dix tables dans le schéma `public` avec RLS, une liste privée d’administrateurs de réglages et deux fonctions de lecture publique.

L’import 2026 contient 299 territoires, dont 279 communes et 17 cantons, avec 298 contours valides et 580 relations. Un deuxième import a confirmé l’idempotence. Les modes Démonstration et Supabase utilisent la même interface. En mode Supabase, les zones publiques sont lues en base. Les exemples privés restent propres au mode Démonstration. La section État technique présente le diagnostic sans clé ni secret.

| Vérification | Résultat local |
| --- | --- |
| Démarrage Docker et migrations | Pile démarrée, deux migrations appliquées |
| Publication réseau | API 54321, PostgreSQL 54322, Studio 54323 et Mailpit 54324 sur `127.0.0.1` |
| Import, PostGIS et RLS | 3 tests réussis, avec vérification REST, géométries, séparation des droits et écriture autorisée en transaction annulée |
| Next.js en mode Supabase | 2 tests HTTP réussis, dont une panne simulée sans repli fictif |
| Vitest et Playwright | 11 tests unitaires et 14 tests fonctionnels réussis |
| Lint, TypeScript et compilation | Réussis |
| Démarrage réel Windows | HTTP 200 vérifié en développement dans les deux modes. La carte et l’état technique répondent aussi sous Chromium à 360 px en mode Supabase. |
| Sauvegarde | Archive `pg_dump` vérifiée avec `pg_restore --list`. Restauration complète à valider sur une pile distincte. |

Docker Desktop publiait initialement les ports sur toutes les interfaces malgré le réglage du réseau. La pile a été arrêtée avec conservation des volumes, puis relancée avec des publications explicites sur la boucle locale. Le premier téléchargement Docker a rencontré une limite temporaire du registre et a réussi après reprise. GitHub Actions est configuré pour une pile jetable. Son exécution distante reste à vérifier.

La phase 3B devra relier les autorisations aux comptes, mettre en service les parcours d’invitation et de connexion, et ouvrir les accès aux données internes par des politiques dédiées. Consulter [la procédure locale](SUPABASE.md), [les opérations sur la base](DATABASE.md) et [la préparation à l’hébergement](DEPLOYMENT.md).

## Phase 2A — Référentiel géographique et cartographie

- Le modèle couvre pays, région, département, canton administratif, commune, secteur personnalisé et lieu géolocalisé. Il conserve les codes INSEE disponibles et les relations multiples. Les rattachements du COG et les recouvrements spatiaux IGN sont distingués.
- L’import versionné sélectionne les départements demandés. Le lot de consultation couvre la Haute-Savoie (74) et ses niveaux parents. Le lot du Territoire de Belfort (90) est conservé dans les fixtures techniques. Le secteur et les lieux de démonstration sont fictifs et séparés du lot public.
- `/carte` charge Leaflet 1.9.4 et React Leaflet 5.0.0 côté navigateur. Elle permet le zoom, le déplacement, la recherche de commune, la sélection par couche ou via les contrôles, le recentrage automatique et la consultation des lieux fictifs. L’activation d’un fond HTTPS est facultative et exige une attribution.
- **Configuration**, dans le menu principal, ouvre six sous-rubriques. Territoires et Relations géographiques proposent recherche, filtres et fiches. Types de lieux présente les catégories et leurs codes. Les formulaires généraux, cartographiques et de fond enregistrent les valeurs dans le navigateur.
- La carte affiche le code, le type et le millésime de la sélection. Les couches sont commutables indépendamment, et un fond peut être choisi durant la consultation. La présentation suit le thème partagé. Les marqueurs combinent des lettres, des couleurs du thème et des libellés accessibles.
- Le stockage PostGIS et les contraintes de relations sont décrits dans [la documentation géographique](GEOGRAPHY.md). Le [contrat des réglages et l’adaptateur local](CARTOGRAPHY.md) préparent un remplacement futur par une persistance autorisée côté serveur.

### Vérifications 2A

| Vérification | Résultat |
| --- | --- |
| Imports COG et IGN 2026 | Correspondance SHA-256 vérifiée pour les lots 74 et 90. Pour la Haute-Savoie, les 279 codes de communes et les 17 codes de cantons correspondent exactement aux couches IGN. |
| Démarrage Windows | `npm run dev -- --port 3222` répond en HTTP 200 sur l’accueil, la carte et les six sous-rubriques. Contenu d’`AGENTS.md` préservé. |
| Lint, TypeScript strict et compilation de production | Réussis sous Windows avec Node.js 26.14.0 |
| Tests unitaires | 11 réussis, avec contrôle du référentiel, des cantons de Belfort et des préférences |
| Tests fonctionnels | 14 réussis sous Chromium, sur ordinateur et à 360 px. Sélection tactile réelle du polygone, recentrage, visibilité des couches et rechargement des réglages vérifiés. |
| Fond optionnel | Échec de tuiles simulé sous Chromium. Lien d’attribution et repli sur les contours vérifiés. |

### Limites et suite

- Le lot livré utilise des contours généralisés. Les recouvrements calculés servent à la consultation. La validation d’un rattachement réel devra passer par des géométries adaptées et un contrôle serveur.
- La mention « Review timed out » est associée à une interruption d’outillage de la session précédente. La validation locale a été reprise à partir des fichiers du dépôt. Le nouveau parcours cartographique a d’abord révélé qu’un marqueur couvrait une petite commune à faible zoom et que le test d’erreur sélectionnait aussi l’annonceur Next.js. Les sélecteurs de test ont été corrigés et les contrôles relancés.
- L’authentification, les migrations PostgreSQL et les tests RLS restent des travaux ultérieurs.

## Phase 1 — Socle technique

Le socle local couvre le tableau de bord, l’agenda, les lieux, les signalements techniques, le compte et l’aperçu d’administration des comptes. Les écrans sont en français et utilisent des exemples synthétiques en lecture seule. La navigation s’adapte aux petits écrans et aux ordinateurs.

La PWA comprend un manifeste, deux icônes PNG originales « 360 » et un service worker actif lorsque l’application est lancée en mode production. Le service worker charge les pages depuis le réseau. En cas de coupure, il renvoie un document public de reconnexion. Il n’écrit aucune réponse dans Cache Storage.

## Analyse et décisions

- Les fichiers de cadrage s’accordaient sur la démonstration locale, la protection des données et la séparation des phases. Le README décrivait encore un kit à initialiser alors que le dépôt Git existait déjà. La CI référençait des scripts absents. Le README et le workflow correspondent désormais aux commandes du projet.
- Git 2.56.1, Node.js 26.14.0, npm 11.21.3 et Codex CLI étaient disponibles sur Windows. Docker, nvm et fnm étaient absents du PATH. Docker est prévu pour Supabase local en phase 2.
- Next.js 16.5.0, React 19.3.1, TypeScript 5.9.3 et Tailwind CSS 4.3.5 sont verrouillés avec le reste des dépendances. Le lanceur des scripts Next.js lit `config/next.env` avec `process.loadEnvFile()` avant de charger la CLI. Les processus enfants héritent de la variable de désactivation de la télémétrie.
- Les routes de l’App Router conservent le rendu serveur par défaut. La navigation active et l’enregistrement du service worker sont les composants client. Les données synthétiques sont centralisées et les horodatages UTC sont affichés en Europe/Paris.
- Le thème commun reprend les repères visuels du site officiel de Nouvelle Énergie. Montserrat Variable est livrée localement depuis Fontsource. La signature « 360 » est originale. Les paramètres et les règles pour les futurs écrans sont documentés dans [le système graphique](DESIGN_SYSTEM.md).
- Les paramètres Supabase figurent dans `.env.example`. La phase 1 fonctionne sans client Supabase, instance distante ou fichier de secrets. L’affichage conditionnel de l’administration illustre le rôle de démonstration. La mise en place d’autorisations réelles, de RLS et de tests d’accès croisés dépend des ressources de la phase 2.
- Le poste local, GitHub Actions et le futur hébergement ciblent Node.js 26 LTS. GitHub Actions lit `.nvmrc`, et `engines.node` expose la même contrainte à npm et à l’hébergeur. Le workflow utilise des actions GitHub v7 et installe Chromium avec ses dépendances Ubuntu. Le contrôle de contenu est en lecture seule.

## Vérifications

La chaîne locale a été exécutée dans une copie isolée sous Windows avec Node.js 26.14.0 et npm 11.21.3. Les tests fonctionnels utilisent la version de production de l’application.

| Vérification | Résultat |
| --- | --- |
| `npm ci` et installation de Chromium | Réussies |
| `npm run dev -- --port 3218` | Serveur démarré, tableau de bord reçu en HTTP 200 et contenu d’`AGENTS.md` préservé |
| `node config/run-next.mjs telemetry status` | Télémétrie désactivée |
| `npm run lint` | Réussi |
| `npm run typecheck` | Réussi |
| `npm test -- --run` et `npm run test:ci` | 3 tests réussis avec chaque commande, dont les catégories du référentiel, le rôle de démonstration et le fuseau horaire |
| `npm run build` | Réussi, routes de démonstration précompilées |
| `npm run start` et `npm run test:e2e` | Serveur de production démarré par Playwright, 6 tests réussis sur ordinateur et à 360 px |
| Structure de la CI et contrôles graphiques | YAML et références aux scripts vérifiés localement. Les neuf paires de couleurs de texte contrôlées dépassent le rapport de contraste de 4,5:1. |

## Anomalies et limites

- ESLint 10 provoque des conflits de dépendances avec les extensions import, JSX a11y et React du préréglage Next.js. ESLint 9.39.5 est conservé pour cette compatibilité. npm signale la fin de support de cette version.
- Le démarrage de développement échouait sous Node.js 26. Next.js 16.5 combinait `process.execArgv` et les options d’environnement avant de reconstruire `NODE_OPTIONS` pour son serveur enfant. Le drapeau `--env-file`, autorisé sur la ligne de commande et refusé dans `NODE_OPTIONS`, y était ainsi injecté malgré une variable initialement vide. Le lanceur corrigé charge le fichier directement dans l’environnement du processus.
- Next.js 16.5 ajoutait automatiquement deux blocs dans `AGENTS.md` au démarrage. Leur génération est désactivée pour préserver les consignes du projet.
- Le premier `npm ci` dans le dépôt a rencontré un fichier SWC verrouillé pendant qu’un serveur occupait le port 3000. Les dépendances locales ont été rétablies, puis l’installation propre et les vérifications ont abouti dans la copie isolée.
- GitHub Actions n’a pas été exécuté sur le dépôt distant. Les résultats ci-dessus proviennent de Windows.
- Playwright a signalé un chevauchement de variables de couleur de la sortie console sous Windows. Les six scénarios ont abouti.
- La vérification PWA couvre le manifeste, les dimensions des icônes et la coupure réseau sous Chromium. L’installation sur appareil physique reste à vérifier.

## Tâches restantes et prochaines étapes

- Lors d’une phase 2 explicitement demandée, configurer Supabase local puis implémenter les migrations, les invitations et les autorisations serveur. Tester RLS, les accès entre zones et l’escalade de privilèges.
- Appliquer le thème commun aux futurs écrans et contrôles de formulaire.
