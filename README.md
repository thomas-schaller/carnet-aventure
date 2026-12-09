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
