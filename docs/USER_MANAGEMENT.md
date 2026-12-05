# Administrer les comptes et les invitations

## Créer le premier administrateur

Depuis PowerShell, après démarrage ou migration de la pile locale :

```powershell
$env:CAMPAGNE_BOOTSTRAP_EMAIL = 'admin-initial@example.invalid'
$env:CAMPAGNE_BOOTSTRAP_NICKNAME = 'Administrateur fictif'
npm.cmd run auth:bootstrap
Remove-Item Env:CAMPAGNE_BOOTSTRAP_EMAIL, Env:CAMPAGNE_BOOTSTRAP_NICKNAME
npm.cmd run dev:supabase
```

L’opération prend un verrou en base et s’arrête si un administrateur actif existe déjà. Seule une adresse fictive en `.invalid` est acceptée. Demander ensuite un lien sur la page Connexion et l’ouvrir dans Mailpit. Sur la pile de validation, le compte initial fictif `administrateur-local@example.invalid` est déjà présent.

## Inviter et activer un compte

1. Se connecter puis ouvrir **Compte → Invitations**. Saisir une adresse fictive et, si souhaité, un pseudonyme.
2. Choisir le rôle et la commune. Un relais invite des utilisateurs standards dans les communes attribuées par un administrateur.
3. Envoyer l’invitation puis ouvrir le message correspondant dans Mailpit. Ouvrir le lien de confirmation et cliquer sur **Continuer**.
4. Choisir le pseudonyme et activer le compte. Le prochain accès passe par la page Connexion.

La réservation de l’invitation reste en base jusqu’à son activation, son annulation ou son expiration. Un doublon actif est refusé pour la même adresse. L’invitation expire au plus tard au bout de 24 heures. Le jeton Auth peut expirer avant cette limite. Le renvoi remplace le jeton et invalide l’ancien lien. Un invité qui a ouvert le lien peut encore être bloqué avant l’activation si l’invitation est annulée. La confirmation est liée à une session Auth précise.

Un acteur dispose de dix réservations ou renvois sur une fenêtre d’une heure. En local, les demandes de connexion sont limitées par compte et globalement. Si l’identité Auth a été préparée mais que Mailpit n’a pas reçu le lien, utiliser **Renvoyer**. Si la réservation n’a jamais pu être associée à un compte Auth, l’annuler puis relancer l’invitation.

## Suspendre, révoquer ou supprimer

Dans **Gestion des comptes**, sélectionner l’état ou le rôle d’un autre compte puis utiliser **Enregistrer et révoquer les sessions**. Les sessions existantes sont supprimées. Les contrôles RLS appliquent la révocation même à un jeton qui n’a pas encore expiré. Réactiver un compte exige une nouvelle connexion.

La suppression définitive est une opération d’administration contrôlée. Vérifier la demande, révoquer les accès et contrôler les éventuelles obligations de conservation avant de supprimer l’identité via l’administration Auth du projet autorisé. La suppression de l’identité entraîne celle du profil et de ses rattachements. Les invitations associées à cette identité sont supprimées par la relation de base. Les copies Mailpit, sauvegardes et historiques antérieurs suivent une procédure de purge séparée. Préserver la possibilité de gérer le service en vérifiant qu’un autre administrateur actif existe avant de retirer le dernier compte d’administration.

## Tests

Après `npm.cmd run build` et l’installation de Chromium, exécuter `npm.cmd run test:auth`. Le scénario crée des comptes synthétiques à identifiants uniques, lit les messages via Mailpit et retire uniquement ses propres identités et lieux de test. L’expiration est simulée sur une invitation de test, sans manipuler les invitations existantes. [Matrice des droits](AUTHORIZATION.md)
