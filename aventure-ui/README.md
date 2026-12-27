# Carnet d'aventures

## Modèle

Une aventure est composée de plusieurs scènes, d'intrigues et de personnages.
Il y a trois types de scènes :
 - scène attendue,
 - scène altérée,
 - scène d'interruption.



## Objectif


L'interface UI permet de :

- de créer de nouvelles aventures,
- d'ouvrir et supprimer des aventures existantes,
- d'ajouter des scènes à une aventure,
- de modifier les scènes d'une aventure
- de lister les personnages d'une aventure,
- d'ajouter et modifier un personnage d'une aventure,
- de lister les intrigues d'une aventure,
- d' ajouter ou modifier une intrigue à une aventure.
- de poser des questions sous la forme oui / non afin d'aider à la rédaction d'une scène,
- de visualiser et modifier les personnages joueurs.
- de générer des mots aléatoires,
- de lancer des dés,
- de logger les évènements d'une scène.


## Interface utilisateur

![wireframe de l'application](/documentation/images/wireframe.png)

## Installation des dépendances

Les bibliothèques dice 0.1.0 sont distribuées par GitHub Packages. Définir
`NODE_AUTH_TOKEN` avec un jeton de lecture autorisé (`read:packages`) dans
l’environnement, puis exécuter `npm ci`. Aucun clone ni build du frontend
`dice-roller` n’est requis. Le moteur Java reste un service indépendant.

En CI, autoriser le dépôt consommateur à lire les six packages dans leurs
paramètres GitHub Actions, ou définir le secret `PACKAGES_READ_TOKEN` avec
un jeton de lecture autorisé.

## Fiches de personnages partagées

Le carnet utilise `@thomas-schaller/personnage-core` et
`@thomas-schaller/personnage-ui` 0.1.0 depuis GitHub Packages. Le composant
`FicheExterneCarnet` adapte le contexte d'aventure et le thème Material aux ports
publics. Les appels traversent toujours le backend du carnet, y compris les
rattachements et les tirages de caractéristiques. En cas d'échec du rattachement
après création, une nouvelle tentative réutilise le brouillon de la session.
Les règles de création et les composants de fiche sont maintenus dans
`gestion-personnage`, sans copie locale.
