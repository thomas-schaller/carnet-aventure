# Recette inter-applications — systèmes configurables (#44)

Pré-requis : gestion-personnage avec catalogue et création générique (packages
0.1.10), Dice Roller et Carnet d'aventure démarrés ; configurer les URL de service
dans le carnet. Utiliser une base de recette, ou faire une sauvegarde avant migration.

1. Dans gestion-personnage, publier un troisième système, avec un champ à valeur fixe,
   un champ tiré aux dés et au moins un test de caractéristique ou compétence.
2. Actualiser le catalogue du carnet. Créer une aventure avec ce système,
   éventuellement dans un univers déjà associé à une aventure historique.
3. Recharger la page : identifiant et libellé sont conservés. Ajouter un PNJ
   narratif sans fiche ; ajouter un PJ avec une création générique, tirer le
   champ configuré, finaliser la fiche puis la rouvrir.
4. Dans le journal, lancer un test publié avec Dice Roller ; vérifier le résultat,
   sa sauvegarde unique, puis le retrouver après rechargement. Vérifier qu'un
   tirage de création ne crée pas d'entrée au journal.
5. Refuser un rattachement de fiche et un changement de système incompatibles.
6. Archiver le système ou arrêter le gestionnaire : les nouvelles aventures ne
   doivent pas pouvoir choisir ce système, mais les aventures existantes, les
   personnages narratifs et le journal doivent rester consultables.
7. Sur une copie de base historique contenant D&D et l'Anneau Unique, démarrer
   deux fois le carnet : vérifier les identifiants canoniques, les identifiants
   d'aventures/personnages/fiches, les notes et les entrées de journal. Rejouer
   les parcours de création et de test historiques.

Les tests automatisés du carnet utilisent un catalogue distant simulé et une base
H2. La recette avec les trois services réels reste à effectuer avant la clôture
de gestion-personnage#28.

## Recette HTTP automatisable

Sur une pile jetable avec le système publié `DEMO` du scénario de recette de
gestion-personnage (FORCE, EXPLORATION), exécuter :

```sh
python scripts/recette_systeme_configurable.py http://localhost:8081 http://localhost:8083/api/v1
```

Adapter les URL aux ports de la pile. Ce script crée des données de recette,
contrôle la création, les tirages, le refus d'un changement incompatible,
la conservation de la référence et l'idempotence du journal. Il ne supprime
pas ces données et doit être lancé uniquement sur une base de recette.

## CI sur pile isolée

Le workflow Recette inter-applications publie DEMO, compare les résultats du journal à Gestion-personnage et vérifie leur persistance après redémarrage. Pour les dépôts privés, configurer RECETTE_REPOS_TOKEN en lecture ; PACKAGES_READ_TOKEN permet l'installation des packages privés. La recette visuelle et la migration historique restent distinctes.

La recette navigateur utilise la fiche DEMO créée par le scénario HTTP et réalise les deux tests depuis le journal, sans interception réseau. Le test PostgreSQL utilise un schéma temporaire contenant des contraintes et données historiques synthétiques, pas une copie de production. Il vérifie deux exécutions de la migration et l'ouverture à DEMO.
