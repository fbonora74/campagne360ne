# Prompt initial à donner à Codex CLI
Tu es l'ingénieur responsable de Campagne360. Lis AGENTS.md, docs/SPEC.md, docs/SECURITY.md et config/defaults.json. Inspecte le dépôt. Propose un plan court et réalise seulement la phase 1: initialiser une PWA Next.js TypeScript mobile-first avec Tailwind, navigation et écrans fictifs utilisant uniquement des données synthétiques, lint, typecheck, tests et build. Aucun service distant, aucune donnée réelle. Adapte les fichiers CI aux scripts réellement présents. Documente les commandes locales. Puis résume les fichiers modifiés, tests réussis/échoués et décisions. Ne commence pas la phase suivante sans demande.

## Prompts suivants (une phase par session)
2. Implémenter migrations locales Supabase, Auth sur invitation, droits et tests RLS négatifs; documenter bootstrap admin et configuration email locale.
3. Ajouter référentiel géographique public, import versionné, administration des lieux et carte de référence; traiter ambiguïtés canton/commune et limites des fournisseurs de tuiles.
4. Ajouter photos privées de lieux avec EXIF facultatif, validation manuelle, purge et signalements techniques; tester refus d'accès.
5. Ajouter agenda interne générique, accessibilité, PWA sans cache privé; vérifier suppression/export et rétention.
6. Audit complet, tests E2E, documentation de déploiement et checklist; ne pas publier automatiquement.
