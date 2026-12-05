# Suivi du projet Campagne360NE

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
