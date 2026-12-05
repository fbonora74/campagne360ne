# Référentiel géographique et carte

## Sources et couverture

| Donnée | Source | Millésime et mise à jour | Licence |
| --- | --- | --- | --- |
| Codes, libellés, niveaux et rattachements officiels | [Insee · fichiers du COG](https://www.insee.fr/fr/information/8740222) et [code France 99100](https://www.insee.fr/fr/metadonnees/geographie/pays/99100-france) | Situation au 1er janvier 2026. Page des fichiers mise à jour le 24 février 2026. | [Licence Ouverte 2.0](https://www.data.gouv.fr/datasets/code-officiel-geographique-1) |
| Contours de région, département, canton et commune | [IGN · ADMIN EXPRESS COG CARTO PE, Géoplateforme WFS](https://cartes.gouv.fr/aide/fr/partenaires/ign/generalites-ign/actualites/2026-05-admin-express-cog/) | Couches nommées `ADMINEXPRESS-COG-CARTO-PE.2026`. Édition annoncée en mai 2026 et service interrogé le 5 décembre 2026. | [Licence Ouverte 2.0](https://www.data.gouv.fr/datasets/admin-express-admin-express-cog-admin-express-cog-carto-admin-express-cog-carto-pe-admin-express-cog-carto-plus-pe) |

L’extrait livré pour la consultation inclut la Haute-Savoie (74), Auvergne-Rhône-Alpes (84) et la France (99100). L’import COG 2026 contient 279 communes et 17 cantons administratifs, soit 299 territoires avec les niveaux parents et 580 relations. Les ensembles de codes de communes et de cantons correspondent exactement aux couches WFS IGN du même millésime. Les repères fictifs d’Annecy et de Cluses constituent un jeu distinct du référentiel public.

Le Territoire de Belfort (90) est conservé dans `tests/fixtures/reference-2026-90.json`. Il vérifie notamment les recouvrements d’une commune avec plusieurs cantons. Ce fichier est utilisé par les tests unitaires.

Les limites CARTO PE sont généralisées pour la cartographie. L’import conserve les polygones reçus, en GeoJSON WGS84 avec coordonnées longitude puis latitude, ainsi que leurs éventuels trous et parties multiples. La France figure dans le catalogue comme parent, avec une couverture cartographique limitée aux départements importés. Un secteur interne peut avoir un contour propre, ou être représenté par les communes qui lui sont associées. Le secteur de démonstration utilise cette seconde option.

## Reproduire un import

Depuis la racine du projet sous PowerShell avec Node.js 26 :

```powershell
npm.cmd ci
npm.cmd run geo:import
npm.cmd run geo:import -- '--departments=01,74' --output=geography-review.json
npm.cmd run geo:import -- --departments=90 --output=tests/fixtures/reference-2026-90.json
```

Le premier import produit `src/features/geography/data/reference.json` à partir de [la configuration](../config/geography.json). Le deuxième écrit un lot distinct pour inspection. Le troisième régénère le fichier de test. Sous Linux, remplacer `npm.cmd` par `npm`. Omettre `--output` pour activer le lot dans l’application après redémarrage du serveur de développement ou recompilation. Les tests fonctionnels attendent le périmètre de consultation livré, la Haute-Savoie.

Le script lit les nomenclatures CSV Insee, filtre les demandes WFS selon les codes demandés, pagine les réponses et recoupe les géométries avec les codes COG. Les fichiers CSV nationaux sont lus à l’import. Les contours téléchargés et le fichier exploité dans le navigateur restent limités au périmètre choisi et à ses régions parentes. Un code départemental inconnu, une réponse WFS incomplète ou un contour obligatoire manquant interrompt l’import en laissant le lot précédent disponible. Le résultat est déterministe pour des réponses sources identiques. Pour actualiser le millésime, vérifier les nouvelles URL, la nomenclature et le nom des couches, puis contrôler la nouvelle sortie avant intégration.

## Cantons et relations

Le fichier conserve des relations explicites entre territoires. Les rattachements départementaux et régionaux, ainsi que les appartenances à un canton administratif unique, proviennent du COG. Pour les communes dont le COG indique un pseudo-canton, le pseudo-canton est exclu du catalogue. On conserve séparément tous les recouvrements entre la commune et les contours des véritables cantons du département. Le calcul retient les surfaces d’intersection supérieures à 0,01 % de la surface communale pour limiter les artefacts de généralisation. Ce seuil est un choix de visualisation. Les liens ainsi obtenus restent des recouvrements cartographiques, sans valeur d’affectation administrative ou de contrôle d’accès.

## Cartographie

Voir [les contrôles de la carte, les fournisseurs et la persistance des réglages](CARTOGRAPHY.md).

## Préparation PostgreSQL et PostGIS

La correspondance prévue est `zones` pour le référentiel, `zone_relations` pour les liens et `places` pour les lieux. Une zone pourra conserver un UUID, un type, un libellé, un millésime et un code officiel facultatif, unique au sein du type et du millésime. Un secteur sans code INSEE conserve son UUID. Chaque version de contour pourra être stockée en `geometry(MultiPolygon, 4326)` via `ST_Multi`. Les lieux utiliseront `geometry(Point, 4326)`. Les colonnes géométriques devront recevoir des index GiST.

La table de liens référencera deux UUID de zones et un type de relation, avec une contrainte unique sur ces trois champs. Lors de l’intégration serveur, `ST_Covers` permettra de retourner tous les candidats à partir d’un point. Un cas ambigu doit rester visible pour validation. Les données privées, les migrations et les politiques RLS seront traitées avec la couche d’autorisation prévue par la spécification.
