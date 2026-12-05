# Spécification initiale
## Périmètre
Outil interne mobile d'administration et de coordination logistique générique. Pas de données électorales individuelles, ni optimisation des opérations de persuasion politique.
## Comptes
Invitation uniquement. Pseudonyme, email dans Auth uniquement, UUID, statut actif/suspendu, rôle admin/relais/membre. Un admin initial créé par procédure serveur documentée. Relais: invitations de membres seulement, dans ses zones; aucun droit d'auto-promotion. Permission manage_places déléguable, limitée à une zone. Invitations expirables, révocables, à usage unique, liées à l'adresse vérifiée; aucune inscription libre. Idempotence et quotas.
## Géographie
Référentiel public versionné France, régions, départements, cantons, communes. Ne pas supposer un arbre strict: une commune peut intersecter plusieurs cantons. Tables zones et zone_relations, relations explicites, codes officiels et millésime. Source INSEE COG et IGN ADMIN EXPRESS; vérifier licences. Association utilisateur-zone N:N; pas de position de résidence. Cartographie du référentiel de lieux, non des déplacements individuels.
## Lieux
Types configurables génériques; nom, catégorie, description, point GPS facultatif, zone, état technique, date de mise à jour. Création manuelle avec épingle sur carte par personne autorisée. Import EXIF facultatif pour une photo de lieu, aperçu puis validation explicite; ne pas conserver l'EXIF ni l'original brut. Résolution spatiale serveur PostGIS ST_Covers, choix manuel si ambigu, pas de déduction silencieuse. Les photos ne doivent pas contenir de personnes identifiables. Stockage privé et URL signées courtes.
## Coordination interne
Agenda générique de rendez-vous internes et suivi administratif. Signalements techniques liés aux lieux, description, statut ouvert/en cours/résolu; notification interne aux responsables autorisés. Pas de coordonnées personnelles dans texte libre. Historique minimal, pas de classement individuel ni carte d'avancement de persuasion politique. Carte filtrable par catégorie de lieu et état technique; dates de mise à jour 1/7/15 jours. Horodatage UTC, affichage Europe/Paris.
## UX
Navigation mobile Accueil / Agenda / Lieux / Compte; administration conditionnelle. Formulaires accessibles, clavier, contrastes, cibles tactiles, erreurs explicites. PWA installable, hors connexion limité à la coquille publique: aucune mise en cache des données privées.
## Modèle à implémenter
profiles, zones, zone_relations, user_zones, permissions, invitations, place_types, places, place_photos, internal_events, technical_reports, audit_events. Auth email séparé. UUID, FK, index, timestamps, RLS et politiques Storage. Géométrie SRID 4326, index GiST. Ne pas exposer les invitations ou journaux aux membres.
## Acceptation
Utilisateur non invité refusé; lien réutilisé refusé; membre incapable de modifier rôle/zone; relais incapable d'accéder à une zone non autorisée; accès direct aux photos privées refusé; photo sans GPS acceptée avec position manuelle; ambiguïté géographique signalée; suppression de compte et purge documentées; interface utilisable à 360px; aucune donnée privée dans le cache PWA.
