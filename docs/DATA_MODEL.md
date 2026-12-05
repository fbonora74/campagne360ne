# Modèle relationnel de la phase 3A

| Table | Responsabilité | Accès Data API |
| --- | --- | --- |
| `geographic_sources` | Nom, URL et licence des producteurs | Lecture publique |
| `reference_editions` | Millésime, départements, provenance, empreinte et date d’import | Lecture publique |
| `zone_types` | Niveaux administratifs et type secteur | Lecture publique |
| `zones` | UUID durable dans une édition, clé de référence, type et code INSEE éventuel | Lecture des zones officielles |
| `zone_geometries` | Contour valide par zone, `MultiPolygon, 4326` | Hérite de la visibilité de la zone |
| `zone_relations` | Lien entre deux zones et nature du lien | Les deux extrémités doivent être publiques |
| `place_types` | Types de lieux génériques | Lecture publique |
| `places` | Lieu administratif, état et point facultatif `Point, 4326` | Fermé en 3A |
| `general_settings` | Nom d’espace et format des dates partagés | Administrateur explicitement autorisé |
| `map_settings` | Périmètre initial, seuil de zoom et couches partagés | Administrateur explicitement autorisé |
| `private.settings_administrators` | Liste d’autorisation liée à `auth.users` | Hors API |

Une édition référence deux sources. Une zone officielle appartient à une édition. Sa clé de référence et le couple type/code INSEE sont uniques par millésime. Un secteur interne n’a ni code INSEE ni millésime et conserve son UUID. Le lien accepte plusieurs cantons pour une commune. Une contrainte de déclencheur contrôle la compatibilité des types et des millésimes des extrémités.

Les index GiST couvrent contours et positions de lieux. Les liens portent une clé composée et un index de recherche inverse. Les dates de création et de modification sont gérées en base. Les tables de réglages ont une ligne initiale chacune. Seules les colonnes de réglage sont modifiables par un administrateur qui figure dans la liste privée. La phase 3B devra relier cette capacité au modèle applicatif des comptes.

`reference_status` et `geography_snapshot` s’exécutent avec les droits de l’appelant et respectent les politiques des tables. Le premier expose un marqueur de version du contrat et l’état du référentiel. Le second fournit un GeoJSON reconstruit par PostGIS et les liens de l’édition la plus récente. [Opérations sur la base](DATABASE.md)

## Ajouts de la phase 3B

| Table | Responsabilité | Visibilité |
| --- | --- | --- |
| `public.profiles` | UUID Auth, pseudonyme, rôle, statut et horodatages | Titulaire actif et administrateurs |
| `public.user_zones` | Rattachement UUID compte/zone avec clé composée | Titulaire actif et administrateurs |
| `private.invitations` | Empreinte de destinataire, rôle, zone, état, expiration, génération et preuve de vérification | RPC filtrées |
| `private.auth_quotas` | Compteurs d’envois sur une fenêtre fixe | Hors Data API |

Le compte Auth conserve l’adresse. Le profil, les autorisations et les invitations liées suivent les clés étrangères. L’envoi et l’activation sont distincts. La preuve d’activation est liée à la session vérifiée et invalidée après usage, annulation ou renvoi. [Autorisations](AUTHORIZATION.md)
