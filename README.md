# Carnet d’aventures solo

Cette application permet de créer et suivre des aventures solo avec un oracle Mythic et
les systèmes de jeu Dungeons & Dragons 5e édition (2024) et L’Anneau Unique v2.
Elle regroupe trois aspects :

- les fiches de personnage ;
- l’oracle ;
- le carnet d’aventure.

## Projet

### Serveur

Depuis la racine, reconstruire et installer les modules locaux avant de démarrer le serveur :

```sh
mvn install -DskipTests
mvn -pl api-aventure spring-boot:run
```
Après une modification Java, arrêter le serveur puis relancer ces commandes. Le lancement du seul module API utilise les dépendances installées dans le dépôt Maven local.

### Client

Depuis la racine du dépôt :

```sh
cd aventure-ui
npm install
npm start
```

## Modèle

### Le carnet d’aventure

Le carnet d'aventure est composé d’une liste de :

- scènes,
- intrigues,
- personnages.

### Les scènes

Ce sont les différentes scènes constituant l'aventure.
Elles sont numérotées de 1 pour la scène initiale à la dernière qui a le plus grand nombre.

Elles ont un titre et une description pouvant contenir du texte et des images.

### Les intrigues

Ce sont les différentes intrigues poursuivies par les personnages joueurs.


### Les personnages

Un personnage possède un nom et peut recevoir une description de son apparence et de sa
personnalité. Il possède également un historique d’événements et un inventaire d’objets.
Il peut avoir une fiche de personnage et un portrait, indépendamment l’un de l’autre.

Le formulaire crée un personnage non-joueur, sans fiche. La case « Personnage joueur » est
ensuite disponible sur sa carte une fois une fiche ajoutée. Le modèle impose la présence
d’une fiche pour un personnage joueur ; il n’exige actuellement ni qu’elle soit complète,
ni que sa création soit validée. Un personnage non-joueur peut avoir une fiche ou aucune.
Pour supprimer la fiche d’un joueur, il faut d’abord le repasser en non-joueur.

La liste distingue les personnages joueurs et non-joueurs. Elle permet de consulter et
modifier les fiches ainsi que de gérer les portraits. Les brouillons sont signalés ; les
fiches validées n’affichent pas de mention « Fiche créée ».

## Systèmes de jeu et fiches de personnage

Une nouvelle aventure doit choisir son `systemeJeu` : `ANNEAU_UNIQUE_V2` ou `DND_5E_2024`.
Le système apparaît sous le titre dans la liste des aventures, puis à côté du titre dans le
bandeau de l’aventure sélectionnée. Les aventures existantes restent lisibles sans système :
la liste indique « Système de jeu non défini » et le choix se fait dans le bandeau.
Le menu « Personnages » donne accès aux fiches ; l’entrée « Scènes » revient aux scènes de
l’aventure sélectionnée.

Un personnage peut être joueur (`estJoueur: true`) ou non-joueur (`false`). Ce statut se
modifie depuis sa carte, sans remplacer sa fiche. Le formulaire de création ne propose
pas de case joueur ; l’API accepte une création avec `estJoueur: true` si une fiche est fournie.
Un personnage peut avoir une seule `fiche`, ou aucune (`null`). Sa fiche contient le système,
un `niveau`, une collection de `caracteristiques` et une collection de `competences`.
Les collections associent les identifiants du catalogue à des valeurs entières ; elles peuvent
être complétées progressivement. La fiche doit utiliser le système de l'aventure, y compris
pour les personnages des communautés. Un changement de système est refusé tant que des
fiches incompatibles existent. Les personnages sont identifiés par un UUID pour modifier
leur fiche sans dépendre de leur nom.

### Organisation du modèle métier

Les classes suivantes se trouvent dans `domaine-aventure`, indépendamment de l’interface
Angular et des contrôleurs HTTP :

- [SystemeJeu](domaine-aventure/src/main/java/aventure/solo/value/SystemeJeu.java) définit les
  identifiants, libellés, caractéristiques et compétences des deux systèmes.
- [Aventure](domaine-aventure/src/main/java/aventure/solo/model/Aventure.java) porte le système
  choisi et contrôle sa compatibilité avec les fiches de ses personnages et communautés.
- [Personnage](domaine-aventure/src/main/java/aventure/solo/model/Personnage.java) porte le statut
  joueur, une fiche facultative, le portrait et son cadrage, l’historique et l’inventaire.
- [FichePersonnage](domaine-aventure/src/main/java/aventure/solo/model/FichePersonnage.java) est
  immuable. Elle porte le système, le niveau, les résultats et les choix de création, ainsi
  que le statut `creationValidee`.
- [ChoixCreation](domaine-aventure/src/main/java/aventure/solo/model/creation/ChoixCreation.java)
  conserve des collections immuables : `identite` pour les choix simples et les notes,
  `scoresBase` pour les attributs avant bonus, `ajustements` pour les bonus, `rangs` pour
  les rangs choisis à l’Anneau Unique et `selections` pour les listes de choix ordonnées.
- [CatalogueCreation](domaine-aventure/src/main/java/aventure/solo/model/creation/CatalogueCreation.java)
  contient les options de création ;
  [ReglesCreation](domaine-aventure/src/main/java/aventure/solo/model/creation/ReglesCreation.java)
  contrôle les choix et calcule les caractéristiques, compétences, valeurs dérivées et erreurs.

Les clés de `ChoixCreation` restent des chaînes : il n’existe pas encore de modèle de choix
entièrement typé et distinct pour chaque système. Les informations du formulaire actuel
sont représentées dans ces collections. Le
[diagramme du domaine](domaine-aventure/src/main/documentation/diagrammeClass.plantuml)
détaille les relations et les limites actuelles.

### Parcours de création et règles couvertes

La création utilise un parcours en trois étapes et distingue le brouillon de la fiche créée.
Les anciennes fiches partielles restent des brouillons ; leurs scores sont conservés sans
inventer de classe, d'historique ou de culture. Les choix sont stockés dans `creation`
(`identite`, `scoresBase`, `ajustements`, `rangs`, `selections`). `creationValidee` ne peut être
activé que si les contrôles du serveur passent. Les valeurs dérivées et erreurs sont recalculées.

Pour D&D 2024, le parcours de personnage débutant (niveau 1) propose les 12 classes,
16 historiques et 10 espèces du livre de base. Il vérifie la série standard, l'achat de
27 points ou les six jets consignés de 4d6, puis les augmentations autorisées par l'historique.
L’IHM indique les compétences acquises automatiquement par l’historique, filtre les choix de
classe et d’espèce en excluant les doublons, et limite les expertises aux maîtrises acquises.
Les compétences d'historique, les choix de classe, les compétences d'espèce, les expertises du
roublard, le don Doué et les langues sont contrôlés. Les modificateurs, bonus de compétences,
sauvegardes, points de vie initiaux et perception passive sont calculés ; les dons Vigilant et
Robuste, la robustesse naine et l'ordre magique du clerc ou druide sont pris en compte.

Pour l'Anneau Unique v2, le parcours propose les six cultures et six vocations de base.
Les attributs sont choisis parmi les répartitions culturelles, les compétences initiales sont
préremplies, les compétences de combat commencent aux rangs 2 et 1, et les 10 points
d'expérience antérieure sont vérifiés avec leurs coûts successifs. Le compteur se met à jour
à chaque modification ; les boutons et la saisie empêchent de dépasser le budget ou de
descendre sous les rangs de base. La répartition d’attributs choisie est visible et reste
indépendante de ce budget. Les compétences favorites,
particularités culturelles, vertu et récompense sont conservées. Les seuils, l'Endurance,
l'Espoir et la Parade sont calculés, avec les ajustements numériques des vertus applicables.
Le formulaire ne demande aucun niveau global pour ce système ; l'ancien champ technique
est conservé pour la compatibilité des données.

Le contrôle automatique couvre ces règles de caractéristiques, compétences et budgets.
Les sélections détaillées de sorts, les outils, l'équipement et les aptitudes particulières
sont consignés à partir du livre dans des champs dédiés : leurs listes, prérequis, prix et
effets particuliers ne sont pas tous validés automatiquement. La progression après la
création, le multiclassage et les suppléments ne sont pas gérés par ce parcours.

### Portraits et recadrage

Chaque personnage peut recevoir un portrait PNG, JPEG ou WebP de 2 Mo maximum. Depuis sa
carte, il est possible d’ajouter ou remplacer l’image, de la recadrer et de la supprimer.
Le recadrage s’ouvre aussi après la sélection d’un nouveau fichier ; l’enregistrement
n’a lieu qu’après confirmation. Annuler laisse le portrait précédent inchangé.

Le cadre carré représente la zone visible dans la liste. L’image se déplace à la souris,
au doigt ou avec les flèches du clavier. Le zoom se règle avec le curseur, les boutons ou
la molette, de 1 à 4. Le minimum remplit le cadre ; il ne permet pas de laisser des marges
pour faire tenir une image rectangulaire entière. « Réinitialiser » recentre le portrait
au zoom minimal.

L’image d’origine est conservée dans `Personnage.image` sous forme d’URL de données Base64.
Le recadrage est enregistré séparément dans `imageCadrage`, un objet
[CadrageImage](domaine-aventure/src/main/java/aventure/solo/value/CadrageImage.java) contenant
`zoom`, `x` et `y`. Les positions sont comprises entre 0 et 100 ; le cadrage par défaut est
`{ "zoom": 1, "x": 50, "y": 50 }`. Cela permet de revenir sur le cadrage sans réimporter
l’image ni perdre les zones masquées.

### API

L’éditeur permet d’ajouter, modifier ou supprimer une fiche sans supprimer le personnage.
L’API expose :

- `GET /aventure/systemes-jeu` : catalogue des champs et choix de création par système.
- `POST /aventure/fiches/apercu` : calcul et erreurs de création, sans enregistrement.
- `PUT /aventure/{id}/systeme-jeu` avec `{ "systemeJeu": "DND_5E_2024" }` : choix du système.
- `POST /aventure/{id}/personnage` : ajout d'un personnage, avec ou sans `fiche`.
- `PUT /aventure/{id}/personnage/{personnageId}/type` avec `{ "estJoueur": true }` : changement PJ/PNJ.
- `PUT /aventure/{id}/personnage/{personnageId}/fiche` : création ou remplacement de la fiche.
- `DELETE /aventure/{id}/personnage/{personnageId}/fiche` : suppression de la fiche, refusée pour un PJ.
- `PUT /aventure/{id}/personnage/{personnageId}/image` : enregistrement de l’image d’origine
  dans `image` et de son cadrage dans `imageCadrage`. Le champ `image` contient l’URL de
  données complète (`data:image/png;base64,…`, JPEG ou WebP). Sans cadrage, le portrait est
  recentré au zoom 1. Le même appel permet de recadrer une image existante en renvoyant
  son original avec le nouveau cadrage, ou de la supprimer avec `{ "image": null }`.

Exemple de brouillon hérité D&D (conservé sans validation de création) :

```json
{
  "systemeJeu": "DND_5E_2024",
  "niveau": 3,
  "caracteristiques": { "FORCE": 16 },
  "competences": { "ATHLETISME": 5 }
}
```

### Persistance

L’aventure et la fiche stockent leur système par identifiant d’enum. Une fiche est reliée
au personnage par une relation un-à-un facultative avec suppression de l’ancienne fiche
lorsqu’elle est remplacée ou retirée.

`FichePersonnageEntity` conserve le niveau, le statut de validation, les caractéristiques et
les compétences. Les choix de création sont enregistrés dans `fiche_creation_identite`,
`fiche_creation_scores`, `fiche_creation_ajustements`, `fiche_creation_rangs` et
`fiche_creation_selections`. L’ordre des sélections est conservé. Les erreurs et valeurs
dérivées sont recalculées depuis les choix ; elles ne sont pas stockées séparément.

Le portrait est stocké dans un champ texte volumineux de `PersonnageEntity` ; son zoom et
ses positions sont stockés dans trois colonnes distinctes. Les anciennes données sans
cadrage sont relues avec les valeurs par défaut.

Les nouveaux champs et tables sont ajoutés par Hibernate au démarrage (`ddl-auto: update`).
Aucun système n’est attribué arbitrairement aux données existantes.

### Limites connues et points à clarifier

- **Cohérence des brouillons à corriger.** Après modification des choix, un brouillon peut
  conserver les caractéristiques et compétences précédemment enregistrées, alors que ses
  valeurs dérivées utilisent déjà les nouveaux choix. Exemple reproduit : Force conservée
  à 17 avec un modificateur recalculé pour une Force de 10. Les scores sont recalculés lors
  de la validation de création ; le brouillon ne garantit pas encore cette cohérence.
- **Statut joueur.** Une fiche vide ou non validée suffit actuellement à autoriser le statut
  PJ. Exiger une fiche complète et validée constituerait une nouvelle règle métier.
- **Détails en texte libre.** Sorts, outils, équipement et aptitudes sont conservés sans
  contrôle exhaustif de leur contenu. `creationValidee` signifie que les contrôles
  implémentés passent, pas que toutes les règles des ouvrages sont vérifiées.
- **Équipement et inventaire.** Les notes d’équipement initial dans les choix de création
  et l’inventaire du personnage sont distincts et ne sont pas synchronisés automatiquement.
- **Évolution des règles.** Les catalogues et calculs ne sont pas versionnés dans les fiches.
  Une modification du moteur peut changer les résultats à la relecture ou faire échouer
  la revalidation d’une fiche précédemment acceptée.
- **Périmètre.** Le parcours vise la création de débutants, sans progression, multiclassage
  ni suppléments. La présence des choix dans le modèle ne garantit pas une couverture
  exhaustive des règles des livres.

### Références des catalogues

Les catalogues s'appuient sur la [fiche française de l'Anneau Unique v2](https://cdn.svc.asmodee.net/production-edgefr/uploads/2024/07/esor2001fr_character_sheets.pdf)
et les [étapes de création D&D 2024](https://www.dndbeyond.com/sources/dnd/br-2024/creating-a-character).
Les options de classe et d'origine sont vérifiées dans les règles 2024 ; les données culturelles
et coûts de l'Anneau Unique sont référencés dans le [guide de création Friday Knights](https://fridayknights.org.uk/the-one-ring-character-creation/).
Les [historiques 2024 en français](https://www.aidedd.org/regles-24/origines-des-personnages/description-des-historiques/)
complètent les quatre historiques des règles gratuites.

## L’oracle

Il fournit un système de réponse oui/non aux questions et une génération d’événements
aléatoires pour orienter les scènes.
