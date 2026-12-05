# Campagne360 — instructions Codex
- Répondre en français. Code TypeScript strict, noms techniques anglais.
- Lire docs/SPEC.md et docs/SECURITY.md avant toute modification.
- Construire une PWA mobile-first de gestion administrative interne, comptes, référentiel de lieux et signalements techniques. Ne pas ajouter de ciblage politique, profils d'électeurs, optimisation de prospection ou suivi individuel géographique.
- Next.js App Router, Supabase PostgreSQL/PostGIS, Auth et Storage privés. Dépendances stables compatibles, versions verrouillées dans package-lock.json.
- Aucun secret, email réel, photo réelle ou dump dans Git. Données de test synthétiques uniquement.
- Autorisation côté serveur et RLS deny-by-default pour chaque table exposée; tester les accès croisés et l'escalade de privilèges.
- Ne jamais exécuter de migration distante, déployer ou publier sans accord explicite. Travailler localement.
- Chaque étape: tests, lint, typecheck, build, documentation; signaler les échecs sans les masquer.
