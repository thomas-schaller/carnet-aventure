# aventure solo
C'est une application permettant de créer et suivre une aventure solo en utilisant le moteur mythic et les règles de Dungeons and dragons en 5ème édition 2024 (version 5.1) .
Il y a trois aspects à gerer : 
* la feuille de oersonnage
* l'oracle
* le carnet d'aventure

## Projet

### serveur
Depuis la racine, reconstruire et installer les modules locaux avant de démarrer le serveur :
```sh
mvn install -DskipTests
mvn -pl api-aventure spring-boot:run
```
Après une modification Java, arrêter le serveur puis relancer ces commandes. Le lancement du seul module API utilise les dépendances installées dans le dépôt Maven local.

### client
Le projet coté client se lance ainsi :
` ng serve`

## Modèle

### le carnet d'aventure

Le carnet d'aventure est composé d'une liste de :
- scènes,
- intrigues,
- personnages.

### Les scenes

Ce sont les différentes scènes constituant l'aventure.
Elles sont numérotées de 1 pour la scène initiale à la dernière qui a le plus grand nombre.

Elles ont un titre et une description pouvant contenir du texte et des images.

### Les intrigues
Ce sont les différentes intrigues poursuivies par les personnages joueurs.


### Les Personnages

Un personnage a au minimum un nom et une description. La description concerne son apparence et sa personnalité.
Il peut avoir un inventaire qui est une liste d'objets.
Il peut avoir une fiche de personnage.
Une fiche de personnage peut être complête ou simplifiée.
Un personnage peut-être incarné par un joueur et dans ce cas, le personnage a une fiche de personnage complête.

Les joueurs incarnent chacun un ou plusieurs personnages et contrôlent alorsces derniers, ce sont les personnages joueurs.
Ces personnages joueurs peuvent rencontrer d'autres personnages durant leurs aventures et peuvent intéragir avec eux. Ce sont les personnages non joueurs.

Les personnages ont un historique. C'est à dire un liste de choses qu'ils ont faites, dits ou leur est arrivé.

Il est nécessaire de lister les personnages rencontrés par les personnages joueurs.


## L'oracle
Il est constitué :
* d'un système de réponse oui/non aux questions.
* d'une génération de scènes.

### Systèmes de jeu et fiches de personnage

Une nouvelle aventure doit choisir son `systemeJeu` : `ANNEAU_UNIQUE_V2` ou `DND_5E_2024`.
Les aventures existantes restent lisibles avec un système non renseigné ; le choix se fait dans
la section « Personnages » du menu latéral, qui permet aussi de gérer les fiches.
L’entrée « Scènes » du même menu revient aux scènes de l’aventure sélectionnée.

Un personnage peut être joueur (`estJoueur: true`) ou non-joueur (`false`). Ce choix est
disponible à la création et modifiable depuis sa carte, sans remplacer sa fiche.
Un personnage peut avoir une seule `fiche`, ou aucune (`null`). Sa fiche contient le système,
un `niveau`, une collection de `caracteristiques` et une collection de `competences`.
Les collections associent les identifiants du catalogue à des valeurs entières ; elles peuvent
être complétées progressivement. La fiche doit utiliser le système de l'aventure, y compris
pour les personnages des communautés. Un changement de système est refusé tant que des
fiches incompatibles existent. Les personnages sont identifiés par un UUID pour modifier
leur fiche sans dépendre de leur nom.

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

L'éditeur de fiche permet d'ajouter, modifier ou supprimer une fiche sans supprimer le personnage.
L'API expose :

- `GET /aventure/systemes-jeu` : catalogue des champs et choix de création par système.
- `POST /aventure/fiches/apercu` : calcul et erreurs de création, sans enregistrement.
- `PUT /aventure/{id}/systeme-jeu` avec `{ "systemeJeu": "DND_5E_2024" }` : choix du système.
- `POST /aventure/{id}/personnage` : ajout d'un personnage, avec ou sans `fiche`.
- `PUT /aventure/{id}/personnage/{personnageId}/type` avec `{ "estJoueur": true }` : changement PJ/PNJ.
- `PUT /aventure/{id}/personnage/{personnageId}/fiche` : création ou remplacement de la fiche.
- `DELETE /aventure/{id}/personnage/{personnageId}/fiche` : suppression de la fiche.

Exemple de brouillon hérité D&D (conservé sans validation de création) :

```json
{
  "systemeJeu": "DND_5E_2024",
  "niveau": 3,
  "caracteristiques": { "FORCE": 16 },
  "competences": { "ATHLETISME": 5 }
}
```

Les nouveaux champs et tables sont ajoutés par Hibernate au démarrage (`ddl-auto: update`).
Aucun système n'est attribué arbitrairement aux données existantes.
Les catalogues s'appuient sur la [fiche française de l'Anneau Unique v2](https://cdn.svc.asmodee.net/production-edgefr/uploads/2024/07/esor2001fr_character_sheets.pdf)
et les [étapes de création D&D 2024](https://www.dndbeyond.com/sources/dnd/br-2024/creating-a-character).
Les options de classe et d'origine sont vérifiées dans les règles 2024 ; les données culturelles
et coûts de l'Anneau Unique sont référencés dans le [guide de création Friday Knights](https://fridayknights.org.uk/the-one-ring-character-creation/).
Les [historiques 2024 en français](https://www.aidedd.org/regles-24/origines-des-personnages/description-des-historiques/)
complètent les quatre historiques des règles gratuites.
