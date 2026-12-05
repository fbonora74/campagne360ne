# Autorisations

| Action | Anonyme | Utilisateur standard | Relais | Administrateur |
| --- | --- | --- | --- | --- |
| Lire le référentiel géographique officiel et les types de lieux | Oui | Oui | Oui | Oui |
| Consulter et modifier son pseudonyme | — | Oui | Oui | Oui |
| Consulter les lieux internes | — | Communes attribuées | Communes attribuées | Tous |
| Créer, renvoyer et annuler des invitations | — | — | Invitations de membres dans ses communes, pour ses propres envois | Oui |
| Gérer les rôles et statuts ou révoquer les sessions d’un autre compte | — | — | — | Oui |
| Gérer les rattachements administratifs | — | — | — | Oui |
| Lire et modifier les paramètres partagés par API | — | — | — | Oui |
| Modifier les valeurs d’affichage de son navigateur | Oui | Oui | Oui | Oui |

Un profil suspendu perd l’accès aux données internes. Il conserve l’accès au référentiel géographique public comme tout visiteur. Une session doit exister dans Auth et correspondre au JWT. Une modification de rôle ou de statut révoque les sessions du compte cible. Le retrait d’une commune à un relais annule ses invitations encore en attente dans cette commune.

Les droits sont issus du profil PostgreSQL et des rattachements explicites. Une appartenance géographique déduite des contours ne confère aucun droit. Les métadonnées modifiables d’Auth sont ignorées pour attribuer les rôles. Le rôle relais ne donne jamais le droit d’attribuer des rôles ou des communes. Les droits d’écriture SQL sont limités au pseudonyme pour le titulaire et aux fonctions de gestion qui contrôlent leur appelant. La gestion des comptes ne propose pas de modifier son propre rôle ou son propre statut.

Les politiques RLS protègent les tables et les RPC privilégiées contrôlent les rôles, la session et, pour les relais, la commune. Le rôle serveur de distribution ne passe dans aucun composant client. La liste de capacité des réglages de la phase 3A est conservée pour l’historique des migrations. Les règles 3B se basent sur le profil administrateur actif.
