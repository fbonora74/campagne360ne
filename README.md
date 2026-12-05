# Campagne360 — kit de cadrage Codex
Ce dépôt contient des spécifications et configurations initiales, pas une application exécutable. Périmètre: administration interne générique, comptes, lieux et signalements techniques. Les fonctions d'optimisation ou de suivi opérationnel de persuasion politique ne sont pas incluses.

## Démarrage
Prérequis: Git, Node.js LTS compatible avec la version de Next.js retenue, npm, Codex CLI; Docker pour Supabase local en phase 2. Voir https://github.com/openai/codex pour l'installation CLI actuelle.
1. Extraire le kit et ouvrir un terminal dans ce dossier.
2. `git init -b main`
3. `codex` puis coller le prompt initial de PROMPT_CODEX.md.
4. Contrôler le résultat et les tests. La CI est un modèle, elle ne fonctionnera qu'après création du package.json, package-lock.json et scripts attendus.
5. Copier .env.example vers .env.local et renseigner uniquement les valeurs locales à la phase 2.
6. Créer un dépôt GitHub public vide après contrôle des secrets, puis configurer origin et pousser manuellement. Choisir la licence avant publication.
7. Après audit et validation juridique, créer un environnement Supabase européen et un projet Vercel; configurer domaine, SMTP, secrets, URL de redirection et migrations par procédure documentée. Aucun déploiement automatique dans ce kit.

## Sources
- https://supabase.com/docs/guides/getting-started/quickstarts/nextjs
- https://geo.api.gouv.fr/decoupage-administratif
- https://guides.data.gouv.fr/guides/reutiliser-des-donnees/utiliser-les-api-geographiques/utiliser-lapi-decoupage-administratif
- https://www.cnil.fr/fr/les-fichiers-de-communication-politique
