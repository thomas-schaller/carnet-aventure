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
- personnages ;
- communautés.

### Les scènes

Ce sont les différentes scènes constituant l'aventure.
Elles sont numérotées de 1 pour la scène initiale à la dernière qui a le plus grand nombre.

Elles ont un titre et une description pouvant contenir du texte et des images.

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
