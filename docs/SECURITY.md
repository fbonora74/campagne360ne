# Sécurité et confidentialité
Avant production: identifier responsable du traitement, vérifier articles 6 et 9 RGPD, nécessité d'une AIPD, contrats sous-traitants, transferts et durée de conservation. Aucune validation juridique présumée. CNIL: https://www.cnil.fr/fr/les-fichiers-de-communication-politique
- Admin MFA; sessions révocables; quotas et limitation de débit; liens à usage unique; redirections autorisées explicitement; protection CSRF adaptée.
- Service role uniquement serveur, jamais NEXT_PUBLIC; secrets dans gestionnaire de déploiement. RLS et tests sur accès REST direct, fonctions et Storage; vues security_invoker si utilisées; fonctions privilégiées search_path fixé et grants minimaux.
- Photos: taille/type contrôlés, décodage et réencodage, suppression métadonnées, pas de fichiers originaux persistants; bucket privé; purge des orphelins. Pas de GPS continu.
- Journal d'administration minimal, sans tokens ni emails; accès limité. Pas de télémétrie tierce par défaut. Cache-Control private, no-store pour données privées.
- Paramétrer conservation après validation juridique, supprimer invitations expirées, procédures export/suppression et sauvegarde/restauration; tester purge y compris cycles de sauvegarde.
- Hébergement UE à vérifier pour base, stockage, emails et logs; ne pas assimiler région UE à conformité automatique.
- Incident: révocation sessions, rotation secrets, analyse et procédure de notification applicable.
