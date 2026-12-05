# Sécurité et confidentialité
Avant production: identifier responsable du traitement, vérifier articles 6 et 9 RGPD, nécessité d'une AIPD, contrats sous-traitants, transferts et durée de conservation. Aucune validation juridique présumée. CNIL: https://www.cnil.fr/fr/les-fichiers-de-communication-politique
- Admin MFA; sessions révocables; quotas et limitation de débit; liens à usage unique; redirections autorisées explicitement; protection CSRF adaptée.
- Service role uniquement serveur, jamais NEXT_PUBLIC; secrets dans gestionnaire de déploiement. RLS et tests sur accès REST direct, fonctions et Storage; vues security_invoker si utilisées; fonctions privilégiées search_path fixé et grants minimaux.
- Photos: taille/type contrôlés, décodage et réencodage, suppression métadonnées, pas de fichiers originaux persistants; bucket privé; purge des orphelins. Pas de GPS continu.
- Journal d'administration minimal, sans tokens ni emails; accès limité. Pas de télémétrie tierce par défaut. Cache-Control private, no-store pour données privées.
- Paramétrer conservation après validation juridique, supprimer invitations expirées, procédures export/suppression et sauvegarde/restauration; tester purge y compris cycles de sauvegarde.
- Hébergement UE à vérifier pour base, stockage, emails et logs; ne pas assimiler région UE à conformité automatique.
- Incident: révocation sessions, rotation secrets, analyse et procédure de notification applicable.

## Périmètre des droits en phase 3A

- La Data API ouvre en lecture les référentiels publics et active RLS pour les tables applicatives. Les secteurs, les lieux internes et les fichiers restent fermés. Une relation ou une géométrie rattachée à un secteur hérite de cette fermeture.
- Les mises à jour des réglages partagés exigent un utilisateur Auth appartenant à la liste privée contrôlée par la base. Les métadonnées fournies par un utilisateur et les droits locaux du navigateur n’accordent aucun accès. La liste est vide sur la pile de travail hors des transactions de test.
- L’adaptateur Next.js emploie la clé publiable côté serveur. Les réponses internes sont dynamiques avec `Cache-Control: private, no-store`. Le service worker charge les navigations depuis le réseau et utilise uniquement un message public quand il est hors connexion.
- Vérifier la publication sur `127.0.0.1` et conserver les fichiers d’environnement, les sauvegardes et les fichiers temporaires Supabase hors de Git. Les inscriptions sont fermées. [Détails de l’installation](SUPABASE.md)

## Phase 3B

- L’identité vérifiée provient de Supabase Auth. RLS contrôle le profil actif et l’existence de la session Auth. Les rôles, rattachements et réglages partagés ne sont modifiables que par les parcours autorisés. Le retrait d’un périmètre de relais annule ses invitations concernées.
- Le jeton du lien est transmis dans un fragment puis consommé côté serveur. Un renvoi remplace la preuve stockée sous forme d’empreinte. Une demande de connexion reçoit une réponse générique pour protéger l’existence des comptes. Les quotas sont appliqués en base.
- Le transport local accepte uniquement les adresses fictives et distribue via Mailpit. Les journaux du conteneur GoTrue et la persistance de son audit sont désactivés pour cette pile. Les entrées historiques synthétiques préexistantes ont été conservées.
- Les données de compte et les sessions sont exclues du cache PWA. L’information de confidentialité reste provisoire. Avant production, vérifier le mécanisme SMTP, la MFA administrateur et les durées de rétention. [Authentification et sessions](AUTHENTICATION.md)
