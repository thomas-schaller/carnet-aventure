# ADR 0001 — Séparer le personnage dans l’aventure de sa fiche de jeu

- Date : 2026-12-10
- Statut : Accepté ; intégration mise en œuvre par l’[ADR 0002](0002-integrer-gestion-personnage-par-le-backend.md).

## Contexte

Le carnet gère aujourd’hui à la fois les personnages qui participent à une aventure
et leurs fiches de jeu. Le modèle `Personnage` contient une `FichePersonnage`, et
la modification de cette fiche passe par le chargement et la sauvegarde de l’aventure
dans `GererFichesPersonnageUseCase`.

Ces deux objets répondent à des besoins différents. Le personnage dans l’aventure
porte un rôle et une histoire dans un récit donné. La fiche décrit ses capacités
selon un système de jeu, avec des règles de création et de progression qui peuvent
être utilisées indépendamment du carnet.

Cette imbrication oblige le carnet à gérer des règles qui ne relèvent pas de son
objectif principal et rend difficile la réutilisation des fiches dans d’autres outils.

## Décision

Nous distinguons deux concepts, chacun sous la responsabilité de son domaine :

- le **personnage dans l’aventure**, géré par le carnet ;
- la **fiche de jeu**, gérée par un gestionnaire de fiches autonome sur le plan métier.

Le carnet référence une fiche par un identifiant plutôt que d’en posséder le modèle
complet et les règles de gestion. L’identifiant du personnage dans l’aventure et
celui de la fiche ont des significations distinctes et ne doivent pas être confondus.

Une fiche peut exister sans être rattachée à une aventure. Un personnage narratif,
notamment un PNJ, peut exister sans fiche. La règle actuelle exigeant une fiche pour
un PJ reste une contrainte du carnet ; sa suppression ne fait pas partie de cette décision.

## Responsabilités du carnet

Le carnet possède et gère :

- l’identité locale du personnage dans une aventure, son nom d’affichage, sa
  description narrative et son portrait dans ce contexte ;
- son rôle de PJ ou de PNJ dans cette aventure ;
- ses relations avec les communautés, les intrigues et les scènes ;
- son historique narratif et les événements qui le concernent dans cette aventure ;
- sa pondération et son éligibilité aux tirages de l’oracle ;
- son rattachement à une fiche, ainsi que le remplacement ou le retrait de ce lien
  dans le respect des contraintes de l’aventure ;
- le choix du système de jeu de l’aventure et le contrôle de compatibilité des
  fiches rattachées ;
- le déroulement du jeu, l’oracle, les scènes et le journal des actions et résultats.

Le carnet conserve les données nécessaires pour comprendre une action passée :
référence de la fiche utilisée, version si disponible, valeurs effectivement
utilisées, paramètres du jet et résultat. Une modification ultérieure de la fiche
ne doit pas modifier l’historique de l’aventure.

## Responsabilités du gestionnaire de fiches

Le gestionnaire de fiches possède et gère :

- l’identité de la fiche et son cycle de vie, indépendamment des aventures ;
- le système de jeu de la fiche et les référentiels nécessaires à sa construction ;
- les choix de création, les brouillons et leur validation ;
- les caractéristiques, compétences, niveaux et autres données mécaniques prises
  en charge par le système de jeu ;
- les valeurs dérivées et les règles de cohérence internes à la fiche ;
- la progression du personnage et la validation des modifications de ses capacités ;
- l’accès aux données de fiche nécessaires aux applications consommatrices.

Le gestionnaire n’a pas besoin de connaître les scènes, les intrigues, le chaos
ou le rôle PJ/PNJ attribué par une aventure. Le carnet ne recalcule pas les valeurs
dérivées dont le gestionnaire est la source de vérité.

Les informations narratives locales et les données de fiche ne sont pas synchronisées
implicitement. Par exemple, modifier le nom d’affichage dans une aventure ne renomme
pas automatiquement la fiche.

## Règles à la frontière des deux domaines

Le carnet contrôle qu’une fiche peut être rattachée à l’aventure ; le gestionnaire
contrôle que cette fiche est valide selon son système de jeu. Ces validations sont
complémentaires.

Les éventuelles copies de données de fiche dans le carnet sont des vues de lecture
ou des instantanés historiques, sans devenir une seconde source de vérité modifiable.
Les changements de capacités passent par le gestionnaire de fiches.

Retirer un personnage d’une aventure ou détacher sa fiche ne supprime pas la fiche
dans le gestionnaire. Inversement, une fiche supprimée ou indisponible ne doit pas
effacer le personnage narratif ni les actions déjà consignées. Les opérations qui
exigent sa consultation doivent signaler explicitement cette indisponibilité.

L’inventaire textuel actuel du carnet reste une information narrative locale.
Si une gestion mécanique de l’équipement est introduite, les quantités, effets et
contraintes correspondants relèveront de la fiche ; leur articulation avec les notes
narratives devra être précisée avant cette évolution.

## Conséquences

- Les règles de création et de progression peuvent évoluer et être réutilisées
  indépendamment du carnet.
- Le carnet se concentre sur le récit et l’orchestration de l’aventure.
- L’intégration demande un contrat explicite de consultation et de modification
  des fiches, ainsi qu’une gestion des références devenues indisponibles.
- La migration devra préserver les fiches existantes, leurs rattachements et les
  informations historiques, sans maintenir deux propriétaires des mêmes données.
- Cette décision décrit une cible : le code actuel reste imbriqué tant que la
  séparation n’a pas été mise en œuvre.

## Décisions ultérieures

Cet ADR fixe la frontière métier. Il ne décide pas encore :

- du découpage en dépôts, processus ou services déployés séparément ;
- du passage des appels du front par le backend du carnet ou de leur accès direct
  au backend de fiches ;
- de la création d’un front dédié et du partage éventuel de composants d’interface ;
- du partage d’une même fiche entre plusieurs aventures ou de la création de copies
  indépendantes pour isoler leur progression ;
- de l’emplacement du moteur de résolution des actions selon le système de jeu ;
- du contrat technique, du mécanisme de versionnement et de la stratégie de migration.

Ces choix feront l’objet d’ADR complémentaires lorsque leurs besoins seront précisés.
