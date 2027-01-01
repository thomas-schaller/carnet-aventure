# Carnet d’aventures solo

Cette application permet de créer et suivre des aventures solo avec un oracle Mythic et
les systèmes de jeu Dungeons & Dragons 5e édition (2024) et L’Anneau Unique v2.
Elle gère l’oracle et le carnet d’aventure. Les fiches de personnage et les systèmes de jeu
sont fournis par le service indépendant `gestion-personnage`, situé dans le dépôt voisin.
Le backend du carnet relaie les appels au gestionnaire de personnages. Le lanceur de dés utilise le moteur indépendant `dice-roller` via un proxy de même origine.


## Aperçu de l’application

Captures de l’interface réelle générées par Playwright avec des données fictives et des réponses API déterministes.

### Aventures

![Aventures](documentation/screenshots/aventures.png)

### Scènes

![Scènes](documentation/screenshots/scenes.png)

### Détail d’une scène

![Détail d’une scène](documentation/screenshots/scene-detail.png)

### Journal

![Journal](documentation/screenshots/journal.png)

### Oracle Mythic

![Oracle Mythic](documentation/screenshots/oracle.png)

### Intrigues

![Intrigues](documentation/screenshots/intrigues.png)

### Personnages joueurs

![Personnages joueurs](documentation/screenshots/personnages-joueurs.png)

### Personnages non-joueurs

![Personnages non-joueurs](documentation/screenshots/personnages-non-joueurs.png)

### Communautés

![Communautés](documentation/screenshots/communautes.png)

### Fiche D&D 2024

![Fiche D&D 2024](documentation/screenshots/fiche-dnd.png)

### Fiche L’Anneau Unique v2

![Fiche L’Anneau Unique v2](documentation/screenshots/fiche-anneau-unique.png)

### Lanceur de dés intégré

![Lanceur de dés intégré](documentation/screenshots/lanceur-des.png)

### Configuration

![Configuration](documentation/screenshots/configuration.png)

[Regénérer les captures](documentation/screenshots-tools/README.md).

## Décisions d’architecture

Les décisions d’architecture sont conservées dans `documentation/adr` :

- [ADR 0001 — Séparer le personnage dans l’aventure de sa fiche de jeu](documentation/adr/0001-separer-personnage-aventure-et-fiche-de-jeu.md).
- [ADR 0002 — Intégrer gestion-personnage via le backend](documentation/adr/0002-integrer-gestion-personnage-par-le-backend.md).
- [ADR 0003 — Panneau partagé de lancer de dés](documentation/adr/0003-integrer-lanceur-des-panneau-lateral.md).
- [ADR 0004 — Déléguer la résolution des tests de personnage](documentation/adr/0004-deleguer-resolution-tests-personnage.md) (migration en cours).

## Projet

### Serveur

Depuis la racine, reconstruire et installer les modules locaux avant de démarrer le serveur :

```sh
mvn install -DskipTests
mvn -pl api-aventure spring-boot:run
```
Après une modification Java, arrêter le serveur puis relancer ces commandes. Le lancement du seul module API utilise les dépendances installées dans le dépôt Maven local.

### Client

Placer le dépôt [dice-roller](https://github.com/thomas-schaller/dice-roller)
à côté de `carnet-aventure` uniquement pour démarrer son backend Java.
Les bibliothèques frontend dice sont installées depuis GitHub Packages (version 0.1.0).
Définir `NODE_AUTH_TOKEN` dans l’environnement avec un jeton autorisé à lire ces
packages (PAT classique `read:packages`), sans le versionner. Depuis la racine du carnet :

```sh
(cd ../dice-roller && BACKEND_PORT=18080 docker compose up --build --wait backend)
cd aventure-ui
npm ci
DICE_BACKEND_URL=http://127.0.0.1:18080 npm start
```

Le port 18080 évite le conflit avec le générateur de mots. Sans surcharge, le proxy
Angular utilise `http://127.0.0.1:8080`. `npm ci` installe les versions verrouillées
et vérifie les intégrités des packages du registre ; aucun dossier `vendor` n’est nécessaire.
Le carnet utilise Angular 22.3.4. Les tests se lancent avec `npm test -- --watch=false`.

### Lanceur partagé

La languette **Lanceur de dés**, en haut à droite, ouvre et referme le panneau coulissant dans le Journal et les vues
Scènes (liste, création, détail). Échap le referme. La configuration et le dernier
résultat restent disponibles entre ces vues pour la même aventure.

- **Lancer libre** dans Scènes, dans les archives et avant le test de début de scène.
  Le lancer ne modifie ni le texte ni le journal.
- **Enregistrement · Scène N** dans le Journal initialisé. Le carnet capture le numéro
  avant l’appel au moteur, puis conserve le résultat obtenu, même en cas de passage à
  la vue Scènes. En cas d’échec de sauvegarde, le panneau conserve le résultat et
  signale l’erreur. Le serveur refuse une scène qui a été clôturée entre-temps.

### Jets de personnages

Les fiches de la section Personnages restent consultables et éditables pour la
création ; les tests de jeu sont effectués dans le **Journal**. L'onglet
**Action d’un personnage** propose les PJ et les PNJ.

Un PJ prépare son test (caractéristique, compétence ou sauvegarde D&D) puis lance
les dés lui-même dans le panneau latéral, préconfiguré et non modifiable. Le
moteur Dice Roller fournit les dés bruts ; le backend du carnet vérifie leur
nombre et leurs faces et calcule le résultat avec la fiche consultée. L'action
et le résultat sont conservés dans **un seul événement**. En cas d'échec
d'enregistrement, les mêmes dés et identifiant sont réutilisés, sans relancer.
Les PNJ utilisent la résolution automatique du journal. Un personnage sans
fiche finalisée peut toujours participer à une action narrative.

## Modèle

### Le carnet d’aventure

Le carnet d'aventure est composé d’une liste de :

- scènes,
- intrigues,
- personnages ;
- communautés ;
- entrées du journal.

### Les scènes

Ce sont les différentes scènes constituant l'aventure.
Elles sont numérotées de 1 pour la scène initiale à la dernière qui a le plus grand nombre.

Elles ont un titre et une description pouvant contenir du texte et des images.

### Dialogues et descriptions

Dans le journal, l’outil **Dialogue ou description** enregistre un passage narratif.
Dans le formulaire d’une scène, la section **Dialogues et descriptions** permet d’en
ajouter, d’en modifier le texte, de les réordonner ou de les retirer avant sauvegarde.

Un dialogue est affiché sous la forme `« - Paroles du personnage »`, avec son nom,
son portrait et une bordure de sa couleur. Les PJ et les PNJ peuvent parler. Le sélecteur du dialogue propose aussi **Nouveau
personnage inconnu…** : un repère facultatif permet de distinguer plusieurs inconnus.
Après création, ce personnage peut être sélectionné dans les dialogues suivants et
nommé ou illustré depuis Personnages.

Chaque résumé possède un éditeur riche (gras, italique, listes, liens et images).
Le bouton **Ajouter un résumé à la suite** fonctionne aussi après un dialogue ou
une description. Les dialogues consécutifs partagent un encadrement ; chaque réplique conserve
ses propres guillemets, le portrait et le nom de son locuteur.
À l’édition d’une ancienne scène, son résumé initial rejoint les blocs du récit
avec sa mise en forme et ses images, sans bloc d’édition supplémentaire en tête.
Le nom est conservé tel qu’il était lors de la rédaction. Un nom vide à la création
d’un personnage donne **Inconnu** ; la section Personnages permet ensuite de le nommer
ou renommer et de choisir sa couleur. Les dialogues déjà enregistrés conservent leur
ancien nom, même après modification de la scène. Leur portrait, son cadrage et leur
couleur suivent les réglages actuels du personnage.

Une description utilise une typographie de narration distincte et peut contenir une
image PNG, JPEG ou WebP de 5 Mo maximum. Les textes des passages sont affichés comme
du texte, sans interpréter le HTML. Les dialogues et descriptions du journal sont
repris dans un récit ordonné : chaque groupe d’événements textuels consécutifs forme
un résumé éditable, séparé du suivant par un dialogue ou une description, avant la
création de la scène. Les blocs de texte, dialogues et descriptions peuvent être alternés
et déplacés ; le résumé riche reste une introduction facultative ; l’historique original reste conservé.

### Le journal et la préparation d’une scène

Le lien **Journal** du menu ouvre `/aventure/{id}/journal`. Le journal sert d’espace de jeu
pour la prochaine scène : les événements sont immédiatement sauvegardés, horodatés et
associés au numéro de cette scène, même si elle n’existe pas encore. Le numéro suivant
est le plus grand numéro de scène enregistré, plus un (1 pour une nouvelle aventure).

Le **test de début de scène est obligatoire**. Tant qu’il n’a pas été sauvegardé pour le
numéro courant, seul son formulaire est proposé : les questions, enregistrements de dés, actions de PJ,
événements libres/aléatoires et la création de scène sont indisponibles. Après une réussite
de sauvegarde, le formulaire d’initialisation disparaît et les outils s’affichent. Le résultat
reste dans l’historique. Une erreur conserve le formulaire et les saisies. Cette obligation
s’applique à chaque nouvelle scène et est également contrôlée par l’API du journal.
Les historiques des scènes précédentes restent consultables pendant cette initialisation.

La génération de **mots d’inspiration** reste accessible dans le formulaire d’initialisation,
sans débloquer les autres outils. Les tables disponibles sont récupérées auprès du générateur,
via `GET /api/words/categories`. Deux sélecteurs permettent de choisir la table du premier
et du second mot, y compris la même table pour les deux. Aucune liste prédéfinie ne remplace
les tables annoncées par le service. Chaque paire est enregistrée avec les deux tables,
l’URL utilisée, son contexte et le numéro de scène. Le dernier tirage d’initialisation reste visible
après rechargement. Les autres actions exigent toujours le test de début de scène.

Les commandes proposées sont :

- **Écrire un événement** : texte libre, jusqu’à 10 000 caractères ;
- **Question à l’oracle** : question oui/non, probabilité choisie et facteur de chaos de
  l’aventure. Une réponse exceptionnelle est indiquée. Si l’oracle déclenche un événement
  aléatoire, il est généré et enregistré dans la même sauvegarde, avec un lien vers la question ;
- **Mots de l’oracle** : génération d’une paire de mots depuis les tables sélectionnées,
  sans tirage de focus ou de cible d’événement ;
- **Dés** : le panneau partagé remplace l’ancien formulaire. Les événements historiques restent lisibles.
  La formule compacte et ses bornes restent disponibles pour le jet facultatif d’un personnage, délégué à Dice Roller ;
- **Action d’un personnage** : sélection d’un PJ ou PNJ de l’aventure puis récit de son action.
  Le mode libre accepte un jet facultatif. Le mode résolution utilise la fiche du personnage ;
- **Tester le début de scène** : écrire le début attendu puis lancer un d10. Au-dessus du chaos,
  la scène est prévue ; dans le chaos, un résultat impair donne une scène altérée, un résultat
  pair une scène interrompue. Une interruption génère aussi un événement aléatoire. Un seul
  test de début est conservé par scène ;
- **Générer un événement aléatoire** : commande indépendante, utilisable pendant le jeu.
  Le focus, les deux mots et la cible sont conservés comme un instantané. Le générateur
  existant respecte les pondérations des PNJ, communautés et intrigues actives ; les PJ
  sont exclus des tirages de PNJ. Les conséquences narratives restent à interpréter.

Les tests de caractéristique, de compétence et de sauvegarde D&D ainsi que les tests
de l’Anneau Unique sont définis et résolus par Gestion-personnage. Le journal affiche
les options du catalogue distant sans interpréter les règles.

À la création d’une scène, le **degré de maîtrise par les PJ** est obligatoire :

- situation plutôt maîtrisée (`MAITRISEE`) : chaos diminué de 1 ;
- situation plutôt hors contrôle (`HORS_CONTROLE`) : chaos augmenté de 1.

Le futur chaos est affiché avant validation et borné entre 1 et 9. L’évolution est appliquée
lors de la sauvegarde réussie, et une reprise de la même création dans le journal ne
l’applique pas une seconde fois. La scène conserve `maitrise`, `chaosAvant` et `chaosApres` ;
le journal conserve aussi ce bilan dans la trace de création. Modifier le titre ou le résumé
d’une scène préserve son bilan et ne recalcule pas le chaos. Le prochain test de début de
scène utilise le nouveau chaos.

Le formulaire de création accessible depuis la liste des scènes propose également le
choix de maîtrise et les mots d’inspiration. Les anciennes scènes, sans bilan, restent
lisibles ; leurs nouvelles colonnes sont facultatives en base.

Les règles de combat, les sorts et les dépenses de ressources ne sont pas automatisés par
ces tests. Les états, avantages et modificateurs de situation sont choisis pour chaque jet.
L’oracle réutilise `MythicFateOracle` : ses probabilités restent celles du moteur simplifié
existant, et ne constituent pas une implémentation complète de la Fate Chart de Mythic v2.
Le test de début de scène est distinct de cet oracle.

**Préparer la création de la scène** ouvre un titre et un résumé riche prérempli avec les
événements du numéro courant, dans leur ordre d’enregistrement. Le résumé peut être réécrit
avant validation. Un générateur de mots est également disponible pendant cette relecture :
il ajoute la paire tirée à la fin du résumé en cours, sans remplacer les modifications.
Le tirage original reste enregistré dans le journal, même si les mots sont retirés du résumé.
Les textes saisis dans le journal sont échappés avant leur conversion en
HTML. Revenir au journal ne crée aucune scène. Après validation, la scène et une trace de
sa création sont sauvegardées ; le journal passe au numéro suivant. L’historique original
reste accessible dans le sélecteur de scène, même si le résumé a été réécrit.

En cas d’erreur, les saisies restent disponibles. Les commandes et créations portent un
UUID : une reprise identique après une erreur réseau réutilise cet UUID et ne relance pas
le tirage ni la création si la première tentative a été sauvegardée. Une commande portant
un ancien numéro de scène est refusée. Les entrées du journal n’ont pas de commande de
modification ou de suppression.

API :

- `GET /aventure/{id}/journal` : numéro en préparation, chaos, historique et résumé prérempli ;
- `POST /aventure/{id}/journal` : commande `{ id, numeroScene, type, ... }`, avec `NOTE`,
  `DES`, `ORACLE`, `ACTION_PJ`, `TEST_SCENE`, `MOTS` ou `EVENEMENT_ALEATOIRE` ;
- `POST /aventure/{id}/journal/des` : résultat `{ id, numeroScene, faces, valeurs, modificateur, total }`.
  Le serveur vérifie la scène, les bornes, la quantité et le total. Un même UUID ne produit
  qu’une entrée `DES`, sans nouveau tirage ;
- `POST /aventure/{id}/journal/scene` : `{ id, numeroScene, titre, description, maitrise }` pour créer
  la scène après relecture. Les trois routes renvoient l’état du journal actualisé.

Les champs propres à une commande sont `contenu` (note, question, action ou scène attendue),
`formule` (dés ou jet libre de PJ), `probabilite` (valeur de `Odds`), `personnageId`,
`resolution` et `choix` pour un test de PJ. `choix` contient `caracteristique`, `competence`,
`seuil`, `mode` (`NORMAL`, `FAVORABLE`, `DEFAVORABLE`), `modificateur`, `desBonus`, `fatigue`
et `melancolique`. Les paramètres de situation omis valent zéro ou faux.
Pour `MOTS`, fournir `tableMots` et `secondeTableMots` (noms exacts fournis par le service),
ainsi que `contexteMots` (`INITIALISATION`, `JOURNAL` ou `CREATION_SCENE`). Si la seconde table
est omise, la première est utilisée pour les deux mots. Le serveur vérifie que les tables
sélectionnées figurent toujours dans la liste du service avant de générer les mots. Seul le contexte `INITIALISATION`
permet de générer des mots avant le test initial.
Une saisie invalide produit une erreur 400 ; une aventure inconnue produit une erreur 404.

Le modèle porte des `EntreeJournal` immuables : UUID, date UTC, numéro de scène, type,
contenu et détails du résultat. Les données sont enregistrées dans `journal_entree`
et `journal_donnees`, avec un ordre stable par aventure. Ces tables sont ajoutées par
Hibernate au redémarrage de l’API ; une aventure existante commence avec un journal vide.
Au démarrage, `MigrationTypesJournal` met à niveau le type de `journal_entree.type` sur
H2 : les anciens `ENUM` deviennent des chaînes de caractères et les anciennes contraintes
d’énumération sont remplacées par une liste issue des types Java courants, incluant `MOTS`.
La migration est répétable, conserve les entrées existantes et les contraintes sans rapport
avec le type du journal. Un redémarrage de l’API suffit pour appliquer cette mise à niveau
sur une base déjà créée ; `ddl-auto: update` seul ne garantit pas la mise à jour des anciennes
listes de valeurs autorisées.

Les anciens endpoints oracle et événements restent disponibles ; les opérations de la
vue Journal passent par les nouveaux endpoints pour être historisées.

L’entrée **Configuration** du menu ouvre `/configuration`. Cette page reste accessible
sans aventure sélectionnée et regroupe les réglages du générateur de mots et du gestionnaire
de personnages. Sans aventure sélectionnée, le menu propose **Aventures** et **Configuration**.
L’entrée Aventures revient à la liste et disparaît lorsqu’une aventure est sélectionnée ;
les sections Scènes, Intrigues, Personnages et Journal la remplacent. Configuration reste
accessible sans perdre la sélection. Le logo et le titre du bandeau sont centrés ; les
commandes d’apparence et de sortie de l’aventure sont regroupées séparément.

Dans la section **Générateur de mots**, **Enregistrer et tester la connexion / charger les
tables** enregistre l’URL, vérifie le service et récupère sa liste de tables. L’adresse est
commune à toutes les aventures et conservée en base dans `configuration_generateur_mots`.
La dernière URL enregistrée est prioritaire sur `generateur.mot.url` ou la variable
`GENERATEUR_MOTS_URL`, qui définissent l’adresse initiale (par défaut `http://localhost:8080`).

Une première vérification est lancée à l’ouverture des réglages ou des outils de mots.
Modifier l’adresse dans le formulaire ne change pas le service actif avant enregistrement.
Une réponse vide est signalée comme une connexion réussie sans tables ; une erreur réseau,
un délai dépassé, une réponse invalide ou un service introuvable (404) est affiché
explicitement. La génération est alors désactivée ; la page Configuration permet de
réessayer. Même si un test échoue, l’adresse valide reste enregistrée pour pouvoir être
retestée, et les saisies restent disponibles après une erreur.

Le journal et les formulaires de scène conservent uniquement les sélecteurs de tables,
le bouton de génération et les mots tirés. Si le service est indisponible, un lien permet
d’ouvrir Configuration. Les nouveaux réglages sont partagés entre les outils de mots
sans recharger l’application. Les mots et les textes déjà saisis sont conservés.

API de configuration :

- `GET /configuration/generateur-mots` : adresse active, état de connexion, tables, message
  et date du test ; cette requête contacte le service ;
- `POST /configuration/generateur-mots/tester` avec `{ "url": "http://localhost:8080" }` :
  enregistrement de l’adresse et test avec récupération des tables. Une URL invalide donne
  une erreur 400 ; un service indisponible renvoie un état `disponible: false` avec une liste vide.

Le service externe reste à démarrer séparément. Ses routes attendues sont
`GET /api/words/categories` pour la liste et `GET /api/words/{category}` pour un mot.
Chaque appel est limité à cinq secondes. Si une paire ne peut pas être obtenue, aucune
entrée partielle n’est sauvegardée : la génération renvoie une erreur 503 et conserve le
résumé en cours. Les deux mots d’une paire sont demandés à la même adresse. Les événements
aléatoires Mythic utilisent également l’adresse configurée ; leurs tables habituelles
`action1`, `action2`, `description1`, `description2` doivent être fournies par ce service.

Références des règles : [structure des scènes Mythic, Word Mill Games](https://www.wordmillgames.com/assets/mythicadventuresheet.pdf),
[ajustement du chaos entre scènes](https://jasonholtdigital.com/resources/writing-and-organizing-scenes/),
[tests D20, D&D 2024](https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game),
[référence des jets de L’Anneau Unique v2](https://notes.nicolevanderhoeven.com/The%20One%20Ring%202e%20Cheat%20Sheet).

### Les intrigues

Les intrigues représentent les quêtes, missions ou objectifs poursuivis dans une aventure.
Le menu « Intrigues » ouvre la liste de l’aventure sélectionnée. L’entrée est désactivée
si aucune aventure n’est sélectionnée et signale la section active pendant la navigation.

« Nouvelle intrigue » ouvre un formulaire avec une description obligatoire (5 000 caractères
maximum). Toute nouvelle intrigue est active (`ACTIVE`) ; aucun état n’est à sélectionner
à la création. Lors de la modification, l’état peut être active (`ACTIVE`), résolue (`RESOLVED`)
ou échouée (`FAILED`).
La liste compacte affiche chaque intrigue sur une ligne, avec sa description, son état et
un bouton de modification. Les descriptions longues sont tronquées ; le texte complet est
accessible au survol ou dans le formulaire de modification. « Modifier l’intrigue » permet
de modifier ces deux informations, y compris de réactiver une intrigue résolue ou échouée.
Annuler ferme le formulaire sans enregistrer. Une erreur de sauvegarde laisse les saisies
disponibles pour une nouvelle tentative.

Chaque intrigue possède un UUID conservé en base, dans les DTO et dans le modèle `Intrigue`.
La modification cible cet identifiant dans l’aventure demandée ; elle ne dépend pas de la
description, qui peut être identique pour plusieurs intrigues. L’API et la persistance
conservent le nom historique `objectif` pour cette fonctionnalité.

Les routes exposées sont :

- `GET /aventure/all` : les intrigues sont incluses dans `objectifs` pour chaque aventure.
- `POST /aventure/{id}/objectif` : création avec `description` ; l’état est toujours `ACTIVE`,
  même si un autre `statut` est envoyé.
- `PUT /aventure/{id}/objectif/{objectifId}` : modification de la description et de l’état.

Exemple de modification :

```json
{
  "description": "Retrouver le Graal à Camelot",
  "statut": "RESOLVED"
}
```

Une description vide ou trop longue est refusée avec une erreur 400. À la modification,
un état invalide est également refusé.
Une aventure ou une intrigue absente de cette aventure produit une erreur 404.
Les descriptions sont enregistrées en texte brut ; les retours à la ligne restent conservés
et sont visibles dans le formulaire de modification.
La colonne `objectif.description` est étendue à 5 000 caractères par la mise à jour Hibernate
au redémarrage de l’API ; les identifiants des intrigues existantes sont conservés.


### Les personnages

Un personnage possède un nom et peut recevoir une description de son apparence et de sa
personnalité. Il possède également un historique d’événements et un inventaire d’objets.
Il peut avoir une fiche de personnage et un portrait, indépendamment l’un de l’autre.

Le formulaire crée un personnage non-joueur, sans fiche. La case « Personnage joueur » est
ensuite disponible sur sa carte une fois une fiche ajoutée. Le modèle impose la présence
d’une fiche pour un personnage joueur ; il n’exige actuellement ni qu’elle soit complète,
ni que sa création soit validée. Un personnage non-joueur peut avoir une fiche ou aucune.
Pour détacher la fiche d’un joueur, il faut d’abord le repasser en non-joueur.

La section Personnages propose trois onglets : « Joueurs », « Non-joueurs » et « Communautés »,
chacun avec son compteur. Seule la liste de l’onglet sélectionné est affichée ; l’onglet
« Non-joueurs » est ouvert par défaut. Dans cet onglet, un sélecteur « Liste / Cartes » permet
de choisir l’affichage. Les cartes restent le mode initial ; la liste compacte présente une
vignette du portrait avec son cadrage, le nom, un aperçu de la description, la présence d’une
fiche et la pondération. Le bouton de détails déplie les commandes complètes du personnage
(fiche, portrait et statut joueur). Le choix de vue est conservé pendant les changements
d’onglet ; les joueurs conservent leur affichage en cartes. Les onglets « Joueurs » et « Non-joueurs » permettent de
consulter les fiches, reprendre les créations en cours et gérer les portraits. Le formulaire d’ajout est
placé au début de l’onglet « Non-joueurs », avant la liste, et n’apparaît pas dans l’onglet
« Joueurs ». Après une création, l’onglet « Non-joueurs » affiche le nouveau personnage.
Les brouillons sont signalés ; les fiches validées n’affichent pas de mention « Fiche créée ».

Dans le domaine, `Aventure.personnagesJoueurs` contient les PJ et `Aventure.groupes` contient
les PNJ et les communautés. `modifierTypePersonnage` déplace le personnage entre ces listes
sans changer son UUID, sa référence de fiche, son portrait, son cadrage, son historique ni son inventaire.
Le déplacement utilise l’identité du personnage ; deux personnages portant le même nom
restent distincts. Un passage répété vers le même statut ne duplique pas le personnage.
Les PJ restent accessibles pour modifier leur fiche ou leur image, et leurs fiches sont
contrôlées lors de la validation de l’aventure et des changements de système.

La vue `Aventure.getPersonnages()` réunit les PNJ de la liste des groupes et les PJ.
La persistance enregistre cette vue dans la collection JPA existante, puis répartit les
personnages dans les deux listes à la lecture selon `estJoueur`. Aucun déplacement de table
ni changement du format HTTP n’est nécessaire : `AventureDTO.personnages` continue à exposer
la liste réunie, que l’interface sépare en joueurs et non-joueurs. L’oracle ne reçoit que
`groupes` et conserve un filtre de sécurité excluant les PJ.

Les liens d’un personnage avec sa communauté restent conservés lorsqu’il devient joueur.
Les mappers préservent les identifiants des communautés et réutilisent une même instance
pour un personnage référencé à plusieurs endroits, afin de ne pas dupliquer ses données.

### Les communautés

Dans la section Personnages, l’onglet « Communautés » permet de créer une communauté et
de modifier ses informations avec « Modifier la communauté ». Le nom (255 caractères
maximum) et la taille sont obligatoires. Les autres informations sont facultatives :

- description, renommée (« Célèbre pour ») et calamité actuelle : textes de 2 000 caractères maximum ;
- traits distinctifs et lieux dignes d’intérêt : listes ordonnées, saisies avec un élément par
  ligne, de 2 000 caractères maximum par élément ; les lignes vides sont ignorées ;
- dirigeant : un personnage existant de l’aventure ;
- individus notables : plusieurs personnages existants de l’aventure, sans doublons ;
- valeur de l’objet le plus cher en PO : montant positif ou nul, avec au plus deux décimales.
  Un champ vide signifie que la valeur est inconnue ; zéro est une valeur renseignée.

Les sélections de personnages incluent les PNJ, les PJ et les membres déjà liés aux
communautés. Elles utilisent leurs UUID et conservent leurs fiches et leur statut.
Un personnage peut être dirigeant ou notable de plusieurs communautés. Retirer un lien
ne supprime pas le personnage de l’aventure. Une référence à un personnage d’une autre
aventure est refusée.

Le bouton « Ajouter une communauté » ouvre le formulaire en tête de liste. Celui-ci est
masqué au départ et se referme après un enregistrement réussi ou une annulation. Les zones
de description, de traits et de lieux occupent toute la largeur et proposent six lignes,
avec une hauteur ajustable. En modification, le formulaire est prérempli et propose
« Enregistrer les modifications » et « Annuler ». Une erreur conserve les saisies.
La modification préserve l’UUID, l’image et la pondération de la communauté. Plusieurs
communautés peuvent porter le même nom.

La liste affiche le nom, la taille, la description et une pondération réglable avec « − »
et « + ». Les autres informations apparaissent dans « Détails de la communauté ».
Après création, « Ajouter une image » permet de choisir une image PNG, JPEG ou WebP de
5 Mo maximum. Elle est affichée en grand sous le nom, en conservant ses proportions et
son contenu entier, notamment pour les cartes. L’import se fait directement, sans
recadrage. Le remplacement et la suppression sont disponibles dans la même ligne.

`Aventure.getCommunautes()` extrait les communautés de `groupes`. L’API les expose dans
`AventureDTO.communautes`, séparément de `personnages`. La table `communaute` conserve les
textes et la valeur en PO (`DECIMAL(19,2)`). Les listes ordonnées sont enregistrées dans
`communaute_traits` et `communaute_lieux`. Les relations partagées utilisent `responsable_id`
et `communaute_notables`. Hibernate ajoute les nouvelles colonnes et tables au redémarrage.
Les anciennes colonnes et relations restent lisibles : les anciens textes de traits et de
lieux deviennent chacun un élément de liste ; la prochaine sauvegarde les transfère vers
les nouvelles listes et relations. Les anciens poids absents sont relus avec un poids de 1.

L’API expose :

- `GET /aventure/all` : communautés et détails inclus pour chaque aventure ;
- `POST /aventure/{id}/communaute` : création ;
- `PUT /aventure/{id}/communaute/{communauteId}` : modification des informations, avec le
  même corps que la création ; les champs facultatifs omis sont vidés ;
- `PUT /aventure/{id}/communaute/{communauteId}/ponderation` : réglage du poids ;
- `PUT /aventure/{id}/communaute/{communauteId}/image` : image et cadrage, ou suppression
  avec `{ "image": null }`.

Exemple de création (remplacer les UUID par ceux de personnages de l’aventure) :

```json
{
  "nom": "Camelot",
  "taille": "VILLE",
  "description": "Une cité fortifiée",
  "traitsDistinctifs": ["Remparts blancs", "Tours élancées"],
  "estCelebrePour": "La Table ronde",
  "calamiteActuelle": "Une famine",
  "dirigeantId": "11111111-1111-4111-8111-111111111111",
  "lieuxInteret": ["Le château", "Le marché"],
  "individusNotablesIds": ["22222222-2222-4222-8222-222222222222"],
  "valeurObjetLePlusCher": 1250.50
}
```

En lecture, `dirigeant` et `individusNotables` contiennent les objets personnages ; en
écriture, les champs `dirigeantId` et `individusNotablesIds` désignent ces personnages.
Les tailles acceptées sont `VILLAGE`, `BOURGADE` et `VILLE`. Une saisie invalide produit
une erreur 400 ; une aventure, une communauté ou un personnage introuvable produit une erreur 404.

### Pondération des PNJ, communautés et intrigues

Chaque personnage non-joueur, communauté et intrigue peut recevoir une `ponderation` entière
de 1 à 3, valant 1 par défaut. Les personnages joueurs sont exclus des tirages de personnages
de l’oracle : aucun contrôle de pondération n’est affiché pour eux. Dans les listes concernées,
les boutons « − » et « + » permettent de diminuer ou d’augmenter le poids des PNJ, communautés et intrigues. Un compteur `1/3`, `2/3` ou `3/3` et trois barres indiquent visuellement la
valeur enregistrée. Les commandes sont désactivées aux bornes et pendant l’enregistrement.
La pondération des PNJ se règle indépendamment de leur fiche et de leur portrait ; celle
des intrigues se règle indépendamment de leur état. Elle ne crée pas de copie supplémentaire
de la ligne dans l’interface.

L’oracle utilise cette valeur lors du choix aléatoire de sa cible : une pondération de 3
représente trois fois le poids d’une valeur de 1 parmi les candidats du même tirage.
Les tirages d’intrigues ne prennent en compte que les intrigues actives ; les résolues et
échouées restent exclues, quelle que soit leur pondération. Les personnages joueurs sont
également exclus des tirages de groupes, même si une ancienne pondération est stockée.
Les communautés participent également aux tirages de groupes avec leur poids de 1 à 3. En l’absence de candidat, l’événement ne désigne
aucune cible.

Les poids sont portés par `Personnage`, `Communaute` et `Intrigue`, exposés dans leurs DTO
et enregistrés dans `personnage.ponderation`, `communaute.ponderation` et `objectif.ponderation`. Les anciennes lignes
sans valeur sont relues avec une pondération de 1. Les nouvelles colonnes sont ajoutées
par Hibernate au redémarrage de l’API.

L’API accepte le corps `{ "ponderation": 2 }` sur les routes suivantes :

- `PUT /aventure/{id}/personnage/{personnageId}/ponderation` ;
- `PUT /aventure/{id}/communaute/{communauteId}/ponderation` ;
- `PUT /aventure/{id}/objectif/{objectifId}/ponderation`.

Une valeur absente, fractionnaire ou hors de l’intervalle 1–3 produit une erreur 400.
Une cible absente de l’aventure demandée produit une erreur 404. La modification de la
pondération d’un personnage joueur est refusée avec une erreur 400. La modification d’une
fiche, d’un portrait, d’un statut ou de la description d’une intrigue conserve sa pondération.
Le passage en PJ rend son poids inactif ; s’il redevient PNJ, son poids précédent est réutilisé.

## Systèmes de jeu et fiches de personnage

Le service `gestion-personnage` est la source des systèmes disponibles, des catalogues,
des étapes de création, de leurs validations et des fiches finalisées. Le carnet découvre
son API par `GET /api/v1`, puis suit les liens `systems`, `creations`, `guide`, `sheet`
et les actions publiées. Les formulaires utilisent les schémas fournis par les guides.
Aucun appel du navigateur n’est adressé directement au service externe.

Les tirages sont effectués par Dice Roller, y compris pendant la création D&D.
« Tirage aux dés → Lancer les dés » utilise son API générique. Les résultats et leur
répartition sont ensuite transmis ensemble au gestionnaire pour validation et
persistance, via « Enregistrer et continuer ». Avant cet enregistrement, le tirage
reste dans le formulaire et se perd si l’utilisateur quitte ou recharge la page.
Chaque résultat apparaît avec son numéro de tirage, y compris lorsque plusieurs
tirages ont la même valeur. Un tirage affecté disparaît des listes des autres
caractéristiques ; revenir à **Choisir…** le rend disponible pour une autre affectation.

Dans **Configuration → Gestionnaire de personnages**, le formulaire permet de saisir son URL et de choisir
**Enregistrer et tester la connexion / charger les systèmes**. L’adresse est enregistrée
en base et commune à toutes les aventures. Elle prime sur `GESTION_PERSONNAGE_URL`
ou `gestion.personnage.url`, dont la valeur initiale est `http://localhost:8082`.
L’URL peut inclure `/api/v1` ; elle est normalisée vers l’adresse du service.
Le port réel dépend du lancement du gestionnaire : son port par défaut est 8080,
également utilisé par défaut par le générateur de mots. Configurer des ports distincts.
Avec Docker, utiliser une adresse joignable depuis le conteneur du backend.
Le service est à démarrer séparément. Chaque appel est limité à cinq secondes.

La création d’une aventure choisit un système parmi ceux annoncés par le service.
Le carnet conserve directement l’identifiant stable du gestionnaire (par exemple
`DND_2024` ou `THE_ONE_RING_2E`). Les identifiants historiques `DND_5E_2024`
et `ANNEAU_UNIQUE_V2` sont normalisés au démarrage, dans les aventures et
les références de fiches. Le catalogue distant est la seule source des systèmes
proposés à la création. Une aventure existante reste lisible même si son système
n’est plus publié ou si le gestionnaire est indisponible.

**Ajouter une fiche** permet de commencer une création dans le carnet ou de rattacher
une création/fiche existante, avec pagination. **Ouvrir la fiche** permet de reprendre les
étapes publiées et de finaliser une création. Un étapier regroupe les choix du système en grandes rubriques aux noms courts,
avec les champs du choix en cours et un bouton **Enregistrer et continuer**. Les profils
d’attributs de l’Anneau Unique sont proposés sous forme de cartes sélectionnables avec
leurs valeurs de Corps, Cœur et Esprit. Les particularités se choisissent en cochant exactement
deux propositions de la culture. Les compétences de combat sont filtrées, avec un choix
secondaire distinct du principal. Pour D&D, les acquisitions fixes de l’historique sont
automatiques et seuls les outils, instruments ou autres précisions nécessaires sont demandés.
Le parcours D&D comporte cinq rubriques : **Classe**, **Origines**, **Caractéristiques**,
**Alignement**, **Finaliser**. Un résumé de la classe, de l’historique, de l’espèce et de
l’alignement précède directement l’étapier. Les vues techniques des options et des
données enregistrées ne sont plus affichées.

Le choix de classe présente ses formations d’armures et maîtrises d’armes. Le choix
d’historique présente ses trois caractéristiques, ses compétences, ses outils et son don.
Dans **Origines → Maîtrises et don**, une ligne rappelle l’historique et ses choix,
une deuxième réunit les compétences et outils de classe, puis une troisième propose
les expertises si la classe en accorde. **Équipement de départ** réunit ensuite les
lots d’historique et de classe et leurs éventuels choix d’outils, avant le choix de l’espèce.
Les achats et l’armure portée restent dans les finitions. Les routes existantes sont
appelées successivement avec leur version courante ; après un refus partiel, les
choix saisis restent visibles et les premiers enregistrements sont signalés.

Les bonus d’historique D&D se choisissent dans des listes **Aucun bonus**, **+1**, **+2**.
Les répartitions **+2/+1** et **+1/+1/+1** sont acceptées ; pour la première, laisser
la troisième caractéristique sur **Aucun bonus**. Les bonus nuls ou vides ne sont pas
envoyés au gestionnaire, et une répartition incorrecte est expliquée avant enregistrement.
À la fin du parcours, les bottes d’armes sont limitées aux armes maîtrisées par la
classe et l’ordre choisi. Les expertises regroupées dans les origines proposent les compétences déjà acquises,
y compris par l’espèce et les dons. Les nouveaux choix de compétences et d’outils
excluent les maîtrises déjà enregistrées. Chaque liste respecte son quota ; un ancien
choix devenu invalide reste visible et décochable pour permettre son remplacement.
Les langues D&D distinguent les deux langues standard de départ des langues
automatiques de la classe. Le roublard connaît le commun et l’argot des voleurs,
choisit deux langues standard, puis une seule langue supplémentaire différente
des quatre déjà acquises. La liste supplémentaire retire ces doublons et rappelle
les langues déjà connues.
Les libellés utilisent les traductions du guide. Les lots d’équipement affichent leur
contenu et leur or ; les choix de règles se font depuis les catalogues, y compris les
ennemis jurés. Le nom est repris du personnage du carnet. Les descriptions narratives
restent modifiables mais sont facultatives et ne bloquent pas la finalisation. Les choix sont envoyés avec la version
courante ; les erreurs de validation et les conflits 409 sont affichés, les saisies restent
présentes. Après un conflit, **Recharger la fiche depuis le service** récupère la version du service.
Les fiches finalisées sont consultables ; leur modification n’est pas encore exposée
par l’API du gestionnaire et n’est donc pas proposée dans le carnet.

Le personnage narratif garde son identité, sa description, son portrait, son inventaire,
son historique, sa pondération et son rôle PJ/PNJ. Il référence une fiche externe par
son UUID, son système et l’adresse du service d’origine. Un changement d’adresse globale
ne redirige pas les liens déjà créés vers une autre base. Les noms locaux et ceux des
fiches ne sont pas synchronisés automatiquement.
**Détacher la fiche** retire uniquement ce lien, sans supprimer la fiche externe ; il faut
repasser un PJ en PNJ avant de détacher sa fiche. Un brouillon rattaché suffit au statut
PJ ; les tests avec résolution nécessitent une fiche finalisée.

Les tests de personnage sont proposés dans le journal uniquement. Le Carnet demande le catalogue et
la préparation à Gestion-personnage, puis transmet les résultats bruts de Dice Roller à son API de
résolution. Un PJ lance explicitement ses dés dans le panneau ; le tirage d’un PNJ est automatique.
Le résultat interprété, la version de fiche et les dés sont conservés dans un événement unique.
Les actions narratives et l’historique restent accessibles lorsque le gestionnaire est indisponible ;
aucun calcul de test local ne remplace le service.

Les colonnes `fiche_externe_id`, `fiche_externe_systeme` et `fiche_externe_url` sont ajoutées
à `personnage`, ainsi que la table `configuration_gestion_personnage`, par Hibernate.
Les valeurs mécaniques consultées ne sont pas persistées comme fiches locales.
Les anciennes fiches ne sont ni migrées ni réutilisées. Les anciens personnages sans
référence externe restent présents, relus comme PNJ jusqu’au rattachement d’une nouvelle fiche.
Les anciennes tables de fiches ne sont pas supprimées automatiquement.

### Images des personnages et communautés, et recadrage

Les personnages et les communautés acceptent les images PNG, JPEG ou WebP de 5 Mo maximum.
Les commandes permettent d’ajouter, remplacer ou supprimer une image.

Les communautés affichent l’image entière en grand, avec sa hauteur proportionnelle à la
largeur disponible. Aucun zoom ni recadrage n’est appliqué, y compris si un ancien cadrage
est encore enregistré. La sélection d’un fichier enregistre directement l’original.

Les personnages utilisent un portrait carré. Leur recadrage s’ouvre après la sélection d’un
nouveau fichier ; l’enregistrement n’a lieu qu’après confirmation. Annuler laisse le portrait
précédent inchangé. Le bouton « Recadrer l’image » permet d’ajuster à nouveau ce portrait.

Le cadre carré représente la zone visible dans la liste. L’image se déplace à la souris,
au doigt ou avec les flèches du clavier. Le zoom se règle avec le curseur, les boutons ou
la molette, de 1 à 4. Le minimum remplit le cadre ; il ne permet pas de laisser des marges
pour faire tenir une image rectangulaire entière. « Réinitialiser » recentre le portrait
au zoom minimal.

L’image d’origine est conservée dans `Groupe.image`, hérité par les personnages et communautés,
sous forme d’URL de données Base64.
Le recadrage est enregistré séparément dans `imageCadrage`, un objet
[CadrageImage](domaine-aventure/src/main/java/aventure/solo/value/CadrageImage.java) contenant
`zoom`, `x` et `y`. Les positions sont comprises entre 0 et 100 ; le cadrage par défaut est
`{ "zoom": 1, "x": 50, "y": 50 }`. Cela permet de revenir sur le cadrage d’un personnage sans réimporter
l’image ni perdre les zones masquées. Les communautés conservent le même format de stockage
pour la compatibilité des données, mais leur affichage utilise toujours l’image entière.

### API

- `GET /configuration/gestion-personnage` : URL active et test de connexion.
- `POST /configuration/gestion-personnage/tester` avec `{ "url": "http://localhost:8082" }` :
  enregistrement de l’adresse et découverte des systèmes, même si le service est indisponible.
- `GET /aventure/systemes-jeu` : systèmes annoncés par le service, adaptés aux identifiants du carnet.
- `POST /gestion-personnage/appeler` avec `{ "method": "GET", "href": "/api/v1", "body": null }` :
  relais JSON vers l’API configurée. Les routes et corps des actions sont fournis par le service.
- `POST /aventure/{id}/personnage/{personnageId}/gestion-personnage/appeler` : même relais,
  utilisant le service d’origine de la référence rattachée.
- `PUT /aventure/{id}/personnage/{personnageId}/fiche` avec `{ "creationId": "UUID externe" }` :
  vérification du système et rattachement, sans confondre les UUID de fiche et de personnage.
- `DELETE /aventure/{id}/personnage/{personnageId}/fiche` : détachement, refusé pour un PJ.
- Les routes narratives, de portrait et de changement PJ/PNJ restent disponibles.

Les anciennes routes `/aventure/fiches/apercu` et `/fiche/valeurs` ne sont plus proposées.
Les erreurs métier du gestionnaire conservent leur statut et leur détail ; une panne réseau
ou un délai dépassé produit une erreur 503. Le relais accepte uniquement les liens de l’API
`/api/v1` du service configuré, sans suivre les redirections vers un autre service.

## L’oracle

Il fournit un système de réponse oui/non aux questions et une génération d’événements
aléatoires pour orienter les scènes.

### Apparence Material 3

Le bouton **Apparence** du bandeau propose les palettes Angular Material M3 Azur/Bleu,
Rose/Rouge, Cyan/Orange, Magenta/Violet et une palette supplémentaire Vert forêt.
Chaque palette est disponible en clair, en sombre ou selon le réglage de l’appareil.
Le choix est conservé dans le navigateur (`carnet-theme`). Les couleurs de surface,
textes, états et formulaires utilisent les rôles Material plutôt que des couleurs fixes.
La navigation s’adapte aux petits écrans et un lien « Aller au contenu » est disponible au clavier.

Références : [Material Design 3](https://m3.material.io/),
[thèmes Angular Material](https://github.com/angular/components/blob/main/guides/theming.md).

### Description, historique et inventaire des personnages

Les détails d’un PJ ou PNJ, en carte ou en liste, permettent de modifier sa description,
de consulter son historique et son inventaire, puis d’ajouter un événement ou un objet.
Les ajouts conservent les entrées existantes. La description peut être vidée ; les ajouts
vides sont refusés. Chaque saisie est limitée à 2 000 caractères. Une erreur conserve le brouillon.
Les modifications ciblent le personnage par UUID dans son aventure et préservent sa fiche,
son statut, son image et ses liens avec les communautés.

API : `PUT /aventure/{id}/personnage/{personnageId}/description`,
`POST /aventure/{id}/personnage/{personnageId}/historique` et
`POST /aventure/{id}/personnage/{personnageId}/inventaire`, avec `{ "texte": "…" }`.

## Déploiement avec Docker Compose

Le déploiement comprend sept services : Nginx pour le front Angular, l’API du carnet,
le moteur de dés, le générateur de mots, le gestionnaire de personnages et deux bases PostgreSQL 17
indépendantes, une pour le carnet et une pour les personnages.
Utiliser Docker Compose 2.17 ou ultérieur avec BuildKit et placer les quatre dépôts côte à côte :

```text
projets/
  carnet-aventure/
  dice-roller/
  generateur-mots/
  gestion-personnage/
```

Depuis `carnet-aventure` :

```sh
test -f .env || cp .env.example .env
# Renseigner DB_PASSWORD dans .env avant le lancement.
# Définir NODE_AUTH_TOKEN dans le shell avant le build (GitHub Packages).
docker compose config --quiet
docker compose up --build -d
docker compose ps
```

Ouvrir **http://localhost:8088**. `WEB_PORT` permet de changer le port ;
`DICE_ROLLER_CONTEXT`, `GENERATEUR_MOTS_CONTEXT` et `GESTION_PERSONNAGE_CONTEXT` indiquent les dossiers des
services voisins si nécessaire. Pour construire l’image Angular, `NODE_AUTH_TOKEN`
est transmis uniquement en secret BuildKit à `npm ci`, jamais dans une couche de l’image.
`DB_PASSWORD` est obligatoire et configure le même
mot de passe dans les deux services PostgreSQL et leurs applications clientes. Pour générer une valeur, utiliser
par exemple `openssl rand -hex 32`, puis la recopier dans `.env` (ignoré par Git).
Si `.env` existe déjà, ajouter uniquement cette variable sans écraser ses autres réglages.
Les premiers builds téléchargent les images de base et les dépendances Maven/npm.
Les images utilisent des constructions multi-étapes ; Maven et Node ne sont pas inclus
dans les images d’exécution. Les processus Java et Nginx s’exécutent sans privilèges root.
Le carnet et le gestionnaire utilisent `SPRING_PROFILES_ACTIVE=docker`, qui active
PostgreSQL. Le carnet conserve H2 pour le profil `local`, actif par défaut hors Docker.
Le pilote PostgreSQL est inclus dans le JAR du carnet. Son profil Docker exige `DB_URL`,
`DB_USERNAME` et `DB_PASSWORD` ; une configuration absente ne bascule pas sur H2.
Il attend que `personnage-db` soit disponible (`pg_isready`). Son image inclut `curl`
et vérifie `GET /actuator/health` ; l’API du carnet attend que le gestionnaire et le
générateur soient sains avant de démarrer. Elle attend aussi sa propre base `aventure-db`.
Le front attend ensuite l’API du carnet. Compose compile les bibliothèques de dés
depuis le contexte supplémentaire `dice_frontend`, sans préparation locale.
Nginx transmet uniquement `/des/api/v1/rolls` au moteur interne `dice-roller:8080`.
Le backend utilise également `DICE_ROLLER_URL` (par défaut `http://localhost:18080`) pour les anciennes commandes de jets libres par formule.
Une panne du moteur ne bloque pas le démarrage du carnet.

Le navigateur utilise `/api` sur la même origine. Nginx transmet ces requêtes à `api:8081` ;
il sert aussi les routes Angular, y compris après un rechargement direct d’une scène.
`runtime-config.js` configure l’adresse de l’API du front sans coder l’adresse du serveur
public dans les bundles. Les builds Docker désactivent l’intégration des polices Google
pendant la compilation ; le navigateur peut toujours les charger, avec une police de secours.

Le générateur est joint depuis l’API sur `http://generateur-mots:8080`. **Si une URL avait
été enregistrée dans le carnet avant migration**, elle reste prioritaire : remplacer son
ancienne valeur `localhost` par `http://generateur-mots:8080` dans « Configuration → Générateur de mots »,
puis utiliser le bouton de test. `localhost` dans un conteneur désigne ce même conteneur.
Les catégories sont incluses dans l’image du générateur. Après une modification de ses
fichiers `categories/`, reconstruire son image et recréer son conteneur.

Le gestionnaire est joint sur `http://gestion-personnage:8080`. Les deux PostgreSQL sont
joints sur `personnage-db:5432` (base `gestion_personnage`) et `aventure-db:5432`
(base `carnet_aventure`), à l’intérieur du réseau Compose. Ces services ne publient aucun
port hôte. Une URL du gestionnaire déjà enregistrée dans le carnet reste prioritaire sur
la variable d’environnement : la mettre à jour dans « Configuration → Gestionnaire de personnages » si
elle pointe encore vers `localhost`.

### Données et maintenance

Les fiches externes utilisent le volume `personnage-postgres-data`, monté dans PostgreSQL
sur `/var/lib/postgresql/data`. Ce volume est distinct de celui de la composition autonome
de `gestion-personnage` : ses anciennes données ne sont pas importées automatiquement.
Le mot de passe d’un volume PostgreSQL déjà initialisé ne change pas simplement en
modifiant `.env` ; il faut aussi modifier celui du rôle dans PostgreSQL.

Les aventures utilisent le volume `carnet-postgres-data`, monté dans le second PostgreSQL
sur `/var/lib/postgresql/data`. Les réglages du générateur de mots et du gestionnaire de
personnages sont aussi conservés dans cette base. Hibernate initialise le schéma au premier
démarrage. `docker compose down` conserve les données ; **`docker compose down -v`
supprime les volumes PostgreSQL et leurs données**.

La bascule Docker vers PostgreSQL ne migre pas automatiquement l’ancienne base H2.
L’ancien volume `carnet-data` n’est plus monté ni déclaré dans cette composition ; il reste
intact dans Docker. Conserver ce volume ou sa sauvegarde si des aventures y sont présentes.
Une importation H2 vers PostgreSQL doit faire l’objet d’une migration explicite : copier
le fichier `.mv.db` dans le conteneur PostgreSQL ne constitue pas une importation.
Le profil local continue d’utiliser le fichier H2 `aventure.mv.db` dans le répertoire
de lancement de l’API, indépendamment des volumes Docker.

```sh
docker compose logs -f           # consulter les journaux
docker compose stop             # arrêter sans supprimer les conteneurs
docker compose up --build -d     # reconstruire et remplacer les services
docker compose down             # retirer les conteneurs, conserver les volumes
```

Le port web est lié à `127.0.0.1` par défaut. Pour une exposition publique, placer un
reverse proxy HTTPS et un contrôle d’accès devant le carnet : l’application n’intègre pas
encore une gestion des comptes utilisateurs. L’API et le générateur ne publient aucun port
hôte dans la composition commune ; les deux bases PostgreSQL restent également internes.

Le générateur peut aussi être lancé seul depuis son propre projet avec `docker compose up
--build -d` ; voir son fichier `README-docker.md`. Il n’est plus une dépendance Maven du carnet.

Références : [ordre de démarrage Compose](https://docs.docker.com/compose/how-tos/startup-order/),
[JAR exécutables Spring Boot](https://docs.spring.io/spring-boot/maven-plugin/packaging.html).

