# Carnet d’aventures solo

Cette application permet de créer et suivre des aventures solo avec un oracle Mythic et
les systèmes de jeu Dungeons & Dragons 5e édition (2024) et L’Anneau Unique v2.
Elle regroupe trois aspects :

- les fiches de personnage ;
- l’oracle ;
- le carnet d’aventure.

## Décisions d’architecture

Les décisions d’architecture sont conservées dans `documentation/adr` :

- [ADR 0001 — Séparer le personnage dans l’aventure de sa fiche de jeu](documentation/adr/0001-separer-personnage-aventure-et-fiche-de-jeu.md).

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
- personnages ;
- communautés ;
- entrées du journal.

### Les scènes

Ce sont les différentes scènes constituant l'aventure.
Elles sont numérotées de 1 pour la scène initiale à la dernière qui a le plus grand nombre.

Elles ont un titre et une description pouvant contenir du texte et des images.

### Le journal et la préparation d’une scène

Le lien **Journal** du menu ouvre `/aventure/{id}/journal`. Le journal sert d’espace de jeu
pour la prochaine scène : les événements sont immédiatement sauvegardés, horodatés et
associés au numéro de cette scène, même si elle n’existe pas encore. Le numéro suivant
est le plus grand numéro de scène enregistré, plus un (1 pour une nouvelle aventure).

Le **test de début de scène est obligatoire**. Tant qu’il n’a pas été sauvegardé pour le
numéro courant, seul son formulaire est proposé : les questions, dés, actions de PJ,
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
- **Lancer les dés** : notation `1d20`, `2d6+3`, `d100`, etc. Les résultats individuels, le
  modificateur et le total sont conservés. La saisie compacte affiche à droite les totaux
  minimum et maximum possibles, modificateur compris, actualisés pendant la saisie
  (également pour le jet facultatif d’un PJ). Limites : 1 à 100 dés, 2 à 1 000 faces ;
- **Action d’un PJ** : sélection d’un personnage joueur de l’aventure puis récit de son action.
  Le mode libre accepte un jet facultatif. Le mode résolution utilise la fiche du personnage ;
- **Tester le début de scène** : écrire le début attendu puis lancer un d10. Au-dessus du chaos,
  la scène est prévue ; dans le chaos, un résultat impair donne une scène altérée, un résultat
  pair une scène interrompue. Une interruption génère aussi un événement aléatoire. Un seul
  test de début est conservé par scène ;
- **Générer un événement aléatoire** : commande indépendante, utilisable pendant le jeu.
  Le focus, les deux mots et la cible sont conservés comme un instantané. Le générateur
  existant respecte les pondérations des PNJ, communautés et intrigues actives ; les PJ
  sont exclus des tirages de PNJ. Les conséquences narratives restent à interpréter.

La résolution d’une action couvre les tests généraux de caractéristique ou de compétence :

- **D&D 5e (2024)** : d20 avec avantage/désavantage, bonus total de compétence renseigné
  dans la fiche (sans ajouter une seconde fois la caractéristique), ou modificateur de
  caractéristique `floor((score - 10) / 2)`. Le total, avec le modificateur de situation,
  est comparé au DD saisi. Un 1 ou un 20 naturel ne donne pas de résultat automatique
  sur ces tests de caractéristique/compétence ;
- **L’Anneau Unique v2** : dé d’exploit et dés de maîtrise selon le rang de compétence,
  jets favorisés/défavorisés, Gandalf, Œil de Sauron, états fatigué et mélancolique,
  dés supplémentaires/retirés et tengwars. Le SR est proposé depuis l’attribut choisi
  (valeur dérivée de la fiche, sinon `20 - attribut`) et reste modifiable.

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

Le bloc « Inspiration de l’oracle » permet de saisir l’adresse du générateur. Le bouton
**Enregistrer et tester la connexion / charger les tables** enregistre l’URL, vérifie le
service et récupère sa liste de tables. Le même réglage est disponible à l’initialisation,
dans le journal et dans les formulaires de scène. Il est commun à toutes les aventures,
partagé entre les blocs de l’interface et conservé en base dans `configuration_generateur_mots`.
La dernière URL enregistrée est prioritaire sur `generateur.mot.url` ou la variable
`GENERATEUR_MOTS_URL`, qui définissent l’adresse initiale (par défaut `http://localhost:8080`).

Une première vérification est lancée à l’ouverture du bloc. Un changement d’adresse bloque
les anciens choix jusqu’au prochain test. Une réponse vide est signalée comme une connexion
réussie sans tables ; une erreur réseau, un délai dépassé, une réponse invalide ou un service
introuvable (404) est affiché explicitement. La génération est alors désactivée ; le bouton
de connexion permet de réessayer. Les mots et les textes déjà saisis sont conservés.
Même si un test échoue, l’adresse valide saisie reste enregistrée pour pouvoir être retestée.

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
Pour supprimer la fiche d’un joueur, il faut d’abord le repasser en non-joueur.

La section Personnages propose trois onglets : « Joueurs », « Non-joueurs » et « Communautés »,
chacun avec son compteur. Seule la liste de l’onglet sélectionné est affichée ; l’onglet
« Non-joueurs » est ouvert par défaut. Dans cet onglet, un sélecteur « Liste / Cartes » permet
de choisir l’affichage. Les cartes restent le mode initial ; la liste compacte présente une
vignette du portrait avec son cadrage, le nom, un aperçu de la description, la présence d’une
fiche et la pondération. Le bouton de détails déplie les commandes complètes du personnage
(fiche, portrait et statut joueur). Le choix de vue est conservé pendant les changements
d’onglet ; les joueurs conservent leur affichage en cartes. Les onglets « Joueurs » et « Non-joueurs » permettent de
consulter et modifier les fiches ainsi que de gérer les portraits. Le formulaire d’ajout est
placé au début de l’onglet « Non-joueurs », avant la liste, et n’apparaît pas dans l’onglet
« Joueurs ». Après une création, l’onglet « Non-joueurs » affiche le nouveau personnage.
Les brouillons sont signalés ; les fiches validées n’affichent pas de mention « Fiche créée ».

Dans le domaine, `Aventure.personnagesJoueurs` contient les PJ et `Aventure.groupes` contient
les PNJ et les communautés. `modifierTypePersonnage` déplace le personnage entre ces listes
sans changer son UUID, sa fiche, son portrait, son cadrage, son historique ni son inventaire.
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
  choisi, les groupes et la liste séparée des personnages joueurs. Elle gère les changements
  de statut et contrôle la compatibilité des fiches des deux listes et des communautés.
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

L’image est stockée dans un champ texte volumineux de `PersonnageEntity` ou
`CommunauteEntity` ; son zoom et ses positions sont stockés dans trois colonnes distinctes. Les anciennes données sans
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

### Modifier une fiche après sa création

« Modifier la fiche » ouvre les valeurs actuelles : niveau, caractéristiques et compétences.
La sauvegarde utilise `PUT /aventure/{id}/personnage/{personnageId}/fiche/valeurs` et conserve
le système, les choix d’origine et la validation de création. Les valeurs sont conservées
en base sans recalcul depuis le personnage débutant ; une colonne facultative `progression`
permet de distinguer ce cas des anciennes fiches. Les limites du système restent vérifiées.
Les bonus de compétence D&D sont des totaux modifiables ; les rangs de L’Anneau Unique restent
compris entre 0 et 6. Les brouillons disposent d’une commande distincte « Reprendre la création ».

## Déploiement avec Docker Compose

Le déploiement comprend trois services : Nginx pour le front Angular, l’API Java 21 et le
générateur de mots Java 21. Les deux projets doivent être placés côte à côte :

```text
projets/
  carnet-aventure/
  generateur-mots/
```

Depuis `carnet-aventure` :

```sh
cp .env.example .env
docker compose up --build -d
docker compose ps
```

Ouvrir **http://localhost:8088**. `WEB_PORT` permet de changer le port ;
`GENERATEUR_MOTS_CONTEXT` indique le dossier du projet générateur si nécessaire.
Les premiers builds téléchargent les images de base et les dépendances Maven/npm.
Les images utilisent des constructions multi-étapes ; Maven et Node ne sont pas inclus
dans les images d’exécution. Les processus Java et Nginx s’exécutent sans privilèges root.
Les contrôles de santé ordonnent le démarrage du générateur, de l’API puis du front.

Le navigateur utilise `/api` sur la même origine. Nginx transmet ces requêtes à `api:8081` ;
il sert aussi les routes Angular, y compris après un rechargement direct d’une scène.
`runtime-config.js` configure l’adresse de l’API du front sans coder l’adresse du serveur
public dans les bundles. Les builds Docker désactivent l’intégration des polices Google
pendant la compilation ; le navigateur peut toujours les charger, avec une police de secours.

Le générateur est joint depuis l’API sur `http://generateur-mots:8080`. **Si une URL avait
été enregistrée dans le carnet avant migration**, elle reste prioritaire : remplacer son
ancienne valeur `localhost` par `http://generateur-mots:8080` dans « Inspiration de l’oracle »,
puis utiliser le bouton de test. `localhost` dans un conteneur désigne ce même conteneur.
Les catégories sont incluses dans l’image du générateur. Après une modification de ses
fichiers `categories/`, reconstruire son image et recréer son conteneur.

### Données et maintenance

La base H2 est enregistrée dans le volume nommé `carnet-data` à `/data/aventure.mv.db`.
Un premier lancement crée une base vide ; la base utilisée dans l’IDE n’est pas importée
automatiquement. `docker compose down` conserve les données. **`docker compose down -v`
supprime les volumes et les aventures enregistrées.**

Pour importer une base existante : arrêter d’abord toute API écrivant dans cette base,
en faire une copie de sauvegarde, puis, avant le premier démarrage sur un volume vide :

```sh
docker compose build
docker compose run --rm --no-deps --user 0 --entrypoint sh api -c \
  'test ! -e /data/aventure.mv.db && cat > /data/aventure.mv.db && chown 10001:10001 /data/aventure.mv.db' \
  < api-aventure/aventure.mv.db
docker compose up -d
```

La commande refuse de remplacer une base déjà présente dans le volume. Adapter le chemin
source si l’API locale utilise un autre répertoire de travail.

```sh
docker compose logs -f           # consulter les journaux
docker compose stop             # arrêter sans supprimer les conteneurs
docker compose up --build -d     # reconstruire et remplacer les services
docker compose down             # retirer les conteneurs, conserver les volumes
```

Le port web est lié à `127.0.0.1` par défaut. Pour une exposition publique, placer un
reverse proxy HTTPS et un contrôle d’accès devant le carnet : l’application n’intègre pas
encore une gestion des comptes utilisateurs. L’API et le générateur ne publient aucun port
hôte dans la composition commune. H2 convient ici à une instance unique de l’API ; ne pas
partager son fichier entre plusieurs réplicas.

Le générateur peut aussi être lancé seul depuis son propre projet avec `docker compose up
--build -d` ; voir son fichier `README-docker.md`. Il n’est plus une dépendance Maven du carnet.

Références : [ordre de démarrage Compose](https://docs.docker.com/compose/how-tos/startup-order/),
[JAR exécutables Spring Boot](https://docs.spring.io/spring-boot/maven-plugin/packaging.html).
