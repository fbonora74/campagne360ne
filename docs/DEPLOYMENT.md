# Préparation du futur hébergement

Le projet se teste sous Node.js 26 LTS avec des dépendances verrouillées. La CI construit l’application et vérifie séparément une pile Supabase jetable sur le runner, à partir des migrations et de l’extrait versionné. Ce workflow ne requiert aucun secret de production.

Avant le premier déploiement autorisé, choisir et vérifier les régions d’hébergement, effectuer les validations de confidentialité et de sécurité décrites dans [SECURITY.md](SECURITY.md), puis définir une stratégie de sauvegarde avec exercice de restauration. Séparer les environnements de développement, de préproduction et de production.

Configurer les variables serveur de [SUPABASE.md](SUPABASE.md) depuis le gestionnaire de secrets de l’hébergeur. Revoir l’étendue des schémas exposés par la Data API, les politiques RLS et Storage, les redirections Auth et les exigences MFA. Les parcours 3B sont validés avec Mailpit. Le transport SMTP et les exigences de production restent à mettre en service. [Authentification et prérequis SMTP](AUTHENTICATION.md)

Préparer les migrations sur une base de préproduction distincte. Comparer l’historique, valider la sauvegarde, puis reproduire l’import dans un environnement autorisé avec un processus opérateur adapté. Le script `geo:import:db` est volontairement lié au Docker local. Le marqueur de diagnostic de l’application doit évoluer avec le contrat public. Aucun déploiement ou accès distant n’est déclenché par les commandes locales.
