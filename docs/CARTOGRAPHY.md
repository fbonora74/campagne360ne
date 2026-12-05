# Carte et réglages

## Utiliser la carte

**Carte** ouvre le premier département importé ou celui enregistré dans Configuration. La recherche d’une commune accepte son nom ou son code INSEE. Un clic ou un toucher sur un polygone le sélectionne et recentre la vue. La fiche de sélection affiche le type, le code officiel lorsqu’il existe et le millésime. Les noms des communes apparaissent au survol et restent affichés après sélection ou au-delà du seuil de zoom configuré. Le déplacement tactile, le pincement et les boutons de zoom sont disponibles.

Les contrôles de la carte permettent d’afficher séparément les limites, les noms et les lieux. Lorsque les contours et les noms sont masqués, la recherche reste disponible. La légende associe traits, symboles et libellés. Les deux lieux fictifs géolocalisés ont une fiche contextuelle, accessible par leurs marqueurs ou la liste.

Leaflet et React Leaflet sont chargés côté navigateur. Les contours sont livrés avec l’application et le style utilise les paramètres du thème. Les fichiers de contour n’incluent ni données personnelles ni positions d’utilisateurs.

## Sélectionner un fond

- **Contours seuls** affiche le référentiel vectoriel sans appel à un fournisseur.
- **Fond serveur** utilise les trois variables de [.env.example](../.env.example) lorsqu’elles sont valides.
- **Fond personnalisé** utilise le modèle XYZ saisi dans **Configuration → Fournisseur de fond de carte**.

Le modèle d’URL doit utiliser HTTPS et comporter `{z}`, `{x}` et `{y}`. Les variables Leaflet `{s}` et `{r}` sont acceptées. Un texte et un lien HTTPS d’attribution sont requis et s’affichent sous la carte. Vérifier les conditions du fournisseur avant activation. Le navigateur contacte directement le fournisseur choisi. Utiliser uniquement des URL publiques sans identifiants ni secrets. En cas d’échec, l’écran affiche un message et propose **Utiliser les contours seuls**.

## Enregistrer les réglages

**Configuration** est accessible dans le menu principal du profil de démonstration. Territoires et Relations géographiques consultent le référentiel public. Types de lieux présente les catégories et leurs identifiants techniques. Les formulaires enregistrent le libellé d’espace et le format des dates, le département initial, le seuil de zoom des noms, la visibilité initiale des couches et le fond initial.

Les réglages validés sont enregistrés sous `campagne360ne.preferences.v1` dans le stockage local du navigateur. Les changements effectués directement sur la carte durent le temps de la consultation. Pour modifier les valeurs chargées à chaque ouverture, utiliser Configuration. Ces réglages restent propres au navigateur et à l’origine du site. La PWA ne constitue aucun cache de tuiles ou de données privées.

## Intégration serveur à venir

Le contrat TypeScript versionné, les valeurs par défaut et la validation figurent dans `src/features/configuration/preferences.ts`. L’adaptateur `local-preferences.ts` contient les opérations de lecture et d’écriture. L’intégration future pourra remplacer cet adaptateur par une lecture autorisée et une écriture validée côté serveur. Les paramètres partagés devront être associés à leur périmètre de gestion, avec autorisation d’écriture, RLS en refus par défaut et une révision pour prévenir l’écrasement concurrent. Le stockage navigateur de la démonstration ne doit pas servir de source de confiance pour des droits ou des données privées.
