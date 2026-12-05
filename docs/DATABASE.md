# Base PostgreSQL locale

La pile utilise PostgreSQL 17 et PostGIS dans Docker. [Modèle relationnel](DATA_MODEL.md)

## Migrations et contrôles

```powershell
npm.cmd run supabase:start
npm.cmd run supabase:migrate
npm.cmd run geo:import:db
npm.cmd run test:db
```

Le démarrage d’une pile neuve applique les migrations. `supabase:migrate` applique les migrations en attente à la pile locale en place. Les versions appliquées figurent dans `supabase_migrations.schema_migrations`. Ajouter une nouvelle migration pour toute évolution d’un schéma déjà appliqué. L’import lit l’extrait géographique versionné et vérifie le millésime et les départements de `config/geography.json`.

L’import travaille dans une transaction PostgreSQL avec un verrou consultatif. Le contrôle de l’empreinte et des comptes rend le deuxième import sans effet. Un contenu différent pour un millésime présent déclenche un arrêt. Les tests de droits créent des utilisateurs synthétiques et un secteur de test dans une transaction annulée.

## Sauvegarde des données de la phase 3A

Exécuter depuis le dossier du projet. Le nom du conteneur correspond à l’identifiant du projet local. Le dump contient les schémas applicatifs `public` et `private`. Conserver le fichier dans un emplacement protégé et exclu de Git.

```powershell
New-Item -ItemType Directory -Force backups | Out-Null
$archive = "campagne360ne-$((Get-Date).ToString('yyyyMMdd-HHmmss')).dump"
docker exec supabase_db_campagne360ne-3a pg_dump -U postgres -d postgres -Fc -n public -n private -f "/tmp/$archive"
if ($LASTEXITCODE -ne 0) { throw 'Échec de pg_dump' }
docker cp "supabase_db_campagne360ne-3a:/tmp/$archive" "backups/$archive"
if ($LASTEXITCODE -ne 0) { throw 'Échec de docker cp' }
docker exec supabase_db_campagne360ne-3a pg_restore --list "/tmp/$archive"
```

PowerShell 5.1 ne doit pas servir de pipeline binaire pour cet export. La création du fichier dans le conteneur puis la copie préservent les octets. L’arrêt avec `npm.cmd run supabase:stop` conserve aussi les volumes locaux. Un volume conservé sur le même poste reste distinct d’une sauvegarde hors poste.

## Restauration dans une pile de vérification distincte

Créer une copie de travail et attribuer un autre `project_id` et des ports libres à son fichier Supabase. Démarrer cette pile vierge par les scripts du dépôt pour appliquer les mêmes migrations. Vérifier l’identité du conteneur cible avant toute opération :

```powershell
$restoreTarget = 'supabase_db_campagne360ne-restore'
docker ps --filter "name=$restoreTarget" --format '{{.Names}} {{.Ports}}'
```

Dans **cette pile jetable uniquement**, retirer les lignes de référence initiales créées par les migrations, puis restaurer les données sur le schéma déjà migré. Exécuter depuis l’emplacement contenant le dossier `backups` et définir `$archive` avec le nom du fichier à restaurer.

```powershell
docker cp "backups/$archive" "$($restoreTarget):/tmp/$archive"
if ($LASTEXITCODE -ne 0) { throw 'Copie impossible' }
docker exec $restoreTarget psql -U postgres -d postgres -v ON_ERROR_STOP=1 -c "truncate public.zone_types, public.place_types, public.zones, public.zone_relations, public.zone_geometries, public.places, public.general_settings, public.map_settings"
if ($LASTEXITCODE -ne 0) { throw 'Préparation de la pile de restauration impossible' }
docker exec $restoreTarget pg_restore -U postgres -d postgres --data-only --single-transaction --exit-on-error "/tmp/$archive"
```

Vérifier ensuite les comptes et les géométries dans Studio. Le périmètre de cette procédure est la phase 3A, avec une liste d’administrateurs vide hors tests. Lors de l’ajout d’utilisateurs ou de fichiers, la restauration devra inclure les identifiants Auth, les métadonnées Storage et les objets eux-mêmes. La restauration ci-dessus vise une pile de vérification et n’a pas été lancée sur la base de travail.
