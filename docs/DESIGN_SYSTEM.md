# Système graphique Campagne360NE

Campagne360NE adapte les repères visuels du site officiel de Nouvelle Énergie à une application administrative en français. Le tableau de bord, les listes et la navigation répondent aux usages internes. Les libellés, exemples et visuels sont propres à l’application.

## Thème

Modifier [les paramètres du thème](../src/theme/tokens.json) pour régler les couleurs, la famille et les tailles typographiques, les arrondis et la taille minimale des cibles. Le layout transmet ces paramètres aux feuilles de style sous forme de variables CSS. Le manifeste PWA et la métadonnée de couleur du navigateur lisent la même palette. [La feuille globale](../src/app/globals.css) applique les règles communes. Les composants consomment ces styles et utilisent Tailwind pour les grilles et les espacements.

| Usage | Choix |
| --- | --- |
| Navigation et titre d’accueil | Bleu profond `#0f1752` et texte clair |
| Actions et liens | Bleu principal `#1d257a`, assombri au survol des boutons |
| Accent | Chamois clair `#dedbbd` sur fond bleu |
| Page et cartes | Fond `#f9f9f9`, cartes blanches et bordures `#dcdfdf` |
| Texte | Encre `#171b3e`, texte secondaire `#4a5464` |
| États et focus | Pastilles lavande et texte indigo. Anneau indigo sur fond clair et chamois sur fond sombre. |
| Typographie | Montserrat Variable hébergée avec l’application, avec repli Arial puis sans-serif |

Le corps est à 1 rem. Les informations secondaires sont à 0,875 rem. Le titre principal varie de 2 à 3,65 rem selon la largeur et les titres de section sont à 1,25 rem. Les titres utilisent une graisse marquée et un espacement resserré. Les libellés courts de catégorie utilisent des capitales espacées. Les autres libellés gardent la casse de phrase.

## Composants

- Utiliser les cartes claires pour regrouper les informations et les listes séparées pour les enregistrements.
- Utiliser `.primary-action` pour l’action principale visible d’un écran et `.text-link` pour les liens contextuels. Préférer un bouton natif pour une action et un lien pour une destination. La cible mesure au moins 44 px.
- Pour les futurs formulaires, placer un libellé visible au-dessus de chaque champ, utiliser une surface claire, une bordure suffisamment contrastée et l’anneau de focus du thème. Associer l’aide et les erreurs au champ et laisser le texte expliciter l’état. La phase 1 présente des écrans de consultation.
- La navigation principale passe d’une barre inférieure à une colonne latérale à partir de 48 rem. Conserver les mêmes destinations, les libellés visibles, l’indication de page active et les parcours clavier.
- Sur la carte, le thème définit le fond, les contours et la couleur de sélection. La sélection se distingue aussi par l’épaisseur du trait et le nom du territoire affiché. Les marqueurs combinent des lettres, des couleurs du thème et des descriptions textuelles. Plusieurs symboles peuvent cohabiter sur un marqueur. La légende et les listes de sélection donnent accès aux mêmes informations sur ordinateur et sur mobile.
- La signature originale « 360 » associe un disque chamois et des chiffres bleu profond. Elle accompagne le nom Campagne360NE dans l’interface et sert de base aux icônes PNG de la PWA. L’intégration du logo officiel reste conditionnée à une autorisation écrite.

## Sources

- La page d’accueil et sa feuille de style publique observées le 5 décembre 2026 indiquent Montserrat, les bleus `#1d257a` et `#0f1752`, le chamois et les fonds clairs. [Site officiel](https://www.unenouvelleenergie.fr/) · [Feuille de style observée](https://www.unenouvelleenergie.fr/_next/static/css/c88ad58523270568.css)
- L’éditeur conditionne la réutilisation des éléments du site à son autorisation écrite. La police embarquée provient de la distribution indépendante Fontsource avec sa licence OFL, incluse dans le paquet. [Mentions légales](https://www.unenouvelleenergie.fr/mentions-legales/) · [Fontsource Montserrat](https://fontsource.org/fonts/montserrat)
