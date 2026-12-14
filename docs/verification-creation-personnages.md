# Vérification des créations de personnages

Contrôle effectué le 13 décembre 2026 dans le navigateur, avec les vrais services
Carnet d’aventure, gestion-personnage et PostgreSQL. Le projet Docker temporaire
`carnet-parcours` et ses volumes sont séparés de l’environnement utilisateur.
Aucun appel de mutation direct à l’API ni réponse simulée n’a servi à franchir les étapes.

## D&D : guerrier humain, historique Soldat

Parcours effectué : création de l’aventure et du personnage, création de la fiche,
classe Guerrier, historique Soldat, jeu de dés, lot d’équipement A, espèce Humain,
taille Moyenne, compétence Perception et don Chanceux, langues Elfique et Nain,
tableau standard et bonus d’historique, alignement Neutre, compétences de classe
Acrobaties et Histoire, style Défense, trois bottes d’armes, équipement de guerrier A,
cotte de mailles et âge de 30 ans.

Résultat : **fiche finalisée et consultable**. Aucun sort ou caractéristique de magie
n’a été demandé pour Chanceux. Aucun texte narratif n’a été nécessaire.

Blocages reproduits puis corrigés :

- Les champs de magie étaient affichés pour les dons non magiques.
- Le don fixe d’historique était modifiable au lieu de présenter clairement le don
  supplémentaire de l’espèce.
- Les aptitudes de classe réaffichaient les outils d’historique sans catalogue et
  validaient leur valeur contre une liste vide, bloquant la continuation.
- La langue du roublard apparaissait pour un guerrier.

Les champs d’un don dépendent maintenant de son identifiant ; le don d’historique est
conservé et les choix d’aptitudes sont limités à ceux de la classe. Les sélections
hors contexte, déjà enregistrées, sont préservées sans être redemandées.

## Anneau Unique : Hobbit, vocation Champion

Un premier parcours a confirmé qu’un équipement valide pouvait être enregistré et
la fiche finalisée. Un second personnage a ensuite parcouru les formulaires corrigés :
culture Hobbits de la Comté, premier profil d’attributs, Discrétion favorite,
Arcs principal et Épées secondaire, particularités Curieux et Fidèle, âge de 40 ans,
vocation Champion, Chasse et Athlétisme favorites, ennemi juré Orques,
Arcs au rang 3 et Épées au rang 2 pour dix points d’expérience,
Corde et Lanterne, Arc et Épée courte, Chemise de cuir,
récompense Acéré appliquée à l’Arc et vertu Assurance.

Résultat : **fiche finalisée et consultable** avec les nouvelles listes.

Points corrigés :

- Les coûts et le budget d’expérience sont visibles ; les rangs disponibles viennent
  des tables du gestionnaire.
- Une ligne d’arme identifiée par compétence entraînée est présentée dès l’entrée
  dans l’équipement. Les choix respectent la culture et le niveau de vie. Les armes
  de bagarre restent facultatives.
- Les pièces absentes sont représentées explicitement par « Aucun ».
- La récompense propose les pièces équipées compatibles et les noms des armes,
  au lieu d’un indice numérique à deviner.
- Les choix de compétences et de seuil d’une vertu ne sont affichés que pour
  Maîtrise et Prouesse respectivement.

## Vérification automatique

Les tests couvrent les régressions des dons conditionnels, la conservation des choix
historiques, les restrictions d’équipement, le coût d’expérience, les cibles de
récompense, les vertus conditionnelles et la sélection explicite d’une absence de pièce.
Résultats : **120 tests du front** et **202 tests de gestion-personnage** réussis.
La compilation du front avec `production,docker` réussit également. Aucune erreur
JavaScript n’a été relevée dans les deux onglets de finalisation.

Les conteneurs et volumes temporaires de `carnet-parcours` sont supprimés après
la vérification ; les données et conteneurs de l’utilisateur sont conservés.

Ces parcours vérifient deux scénarios complets, pas toutes les combinaisons possibles
de classes, de dons, d’historiques et de cultures.

## Retour d’erreurs pendant la création

Les champs incomplets ou invalides affichent maintenant une explication près du
champ et un récapitulatif au-dessus de « Continuer ». Le bouton et les messages
reposent sur les mêmes validations. Les refus du service apparaissent dans le
formulaire ; le focus et le défilement rendent le message visible sans perdre les
choix saisis. Les détails JSON sont également décodés lorsqu’ils arrivent comme
du texte. Un conflit de version permet de recharger les données.

Une vérification dédiée avec un serveur temporaire simulant un refus HTTP 422 a
confirmé, dans Chrome en 390 × 844, que le message reçoit le focus, reste dans
la zone visible et conserve la sélection. Cette simulation vérifie la présentation
des erreurs, indépendamment des deux parcours réels décrits plus haut.

Résultats après cette correction : **127 tests du front réussis**, compilation
`production,docker` réussie, et test du relais API réussi pour les statuts 422,
409 et 503 avec conservation du détail de l’erreur. La compilation signale encore
le dépassement du budget initial du bundle et la dépendance CommonJS de Quill.

## D&D : tirage des caractéristiques aux dés

La méthode « Tirage aux dés » propose un bouton « Lancer les dés » utilisant
`POST /aventure/{id}/personnage/{personnageId}/tirages-caracteristiques` dans le
carnet. Le lancer utilise `JetDes` et ne contacte pas le gestionnaire. Les quatre
dés de chacun des six tirages et la somme des trois meilleurs sont affichés. Les
résultats sont répartis à l’aide de listes, puis transmis avec la version courante
à l’action `set-attributes` du gestionnaire. Celui-ci accepte les dés externes,
valide la répartition et la sauvegarde. Une relance efface la répartition du
formulaire et conserve les bonus. Avant enregistrement, quitter ou recharger la
page abandonne le tirage local ; après enregistrement, il est relu dans la fiche.

Les tests vérifient le lancer, les versions, les résultats identiques, les
réutilisations excessives, la reprise, la relance et les erreurs du service.
Les **131 tests du front** et la compilation `production,docker` réussissent.
Le test HTTP du carnet vérifie les 24 dés et les erreurs de contexte sans client
de gestion-personnage. Le test HTTP du gestionnaire enregistre directement des
dés externes, les relit après persistance et refuse une répartition incohérente.

## D&D : bonus d’historique

Les trois caractéristiques proposées par l’historique affichent des listes « Aucun
bonus », « +1 » et « +2 ». Les bonus absents, vides ou à zéro sont retirés du corps
envoyé : une répartition +2/+1 contient ainsi deux entrées, et non une troisième
entrée nulle. Un diagnostic local accepte uniquement +2/+1 ou +1/+1/+1 et rappelle
la règle quand la répartition est incomplète ou dépasse les bonus autorisés.

Les tests manipulent les listes pour les deux répartitions, vérifient le corps envoyé
et les messages pour +2 seul ou +2/+2. Ils couvrent également le nettoyage des
valeurs nulles, vides et à zéro.
Après cette correction, les **134 tests du front** et la compilation
`production,docker` réussissent.

## D&D : maîtrises en fin de parcours

La lecture des deux créations de roublard présentes dans l’application a confirmé
que les bottes d’armes proposaient tout le catalogue. Le filtre applique maintenant
les maîtrises de la classe : armes courantes, catégories particulières, armes
individuelles, et propriétés Finesse/Légère lorsque la formation l’exige. Un ordre
accordant les armes de guerre est pris en compte.

Les listes utilisent aussi la préparation enregistrée, y compris les compétences
de l’espèce et des dons, lorsqu’elle n’est pas incluse dans le formulaire courant.
Les choix déjà acquis sont exclus des nouvelles maîtrises ; les expertises sont
limitées aux compétences acquises, sans outils. Le compteur et la désactivation
des cases respectent le nombre demandé, avec un contrôle supplémentaire à l’ajout.
Un ancien choix hors catalogue est affiché séparément et reste décochable : le
filtre ne bloque ainsi pas sa correction.

Les tests vérifient les armes d’un roublard, ses deux expertises et deux bottes,
les compétences enregistrées, le remplacement d’un doublon et le refus d’un ajout
hors catalogue ou au-delà du quota. Résultat : **137 tests du front réussis** et
compilation `production,docker` réussie. Les créations de l’utilisateur ont été
consultées uniquement ; aucune fiche n’a été modifiée pendant la vérification.

## D&D : langues du roublard

La lecture des créations a montré que l’elfique et le nain étaient déjà enregistrés
comme langues de départ. Le sélecteur supplémentaire proposait pourtant de nouveau
l’elfique, le nain et l’argot des voleurs ; le gestionnaire refusait ensuite ces
doublons. Il retire maintenant le commun, les langues fixes de la classe et les
deux langues de départ, et rappelle les quatre langues déjà connues. Le choix d’une
seule langue supplémentaire est obligatoire pour le roublard.

Le nombre de cinq langues est conforme aux règles 2024 : le commun et deux langues
standard de [création](https://www.dndbeyond.com/sources/dnd/br-2024/creating-a-character),
auxquels le [roublard](https://www.dndbeyond.com/sources/dnd/br-2024/character-classes)
ajoute l’argot des voleurs et une autre langue.

Les tests vérifient l’absence des doublons, le quota de deux langues standard,
l’obligation d’une langue supplémentaire, et l’envoi de l’elfique avec la version
courante lorsqu’il n’a pas été choisi au départ. Les fiches de l’utilisateur ont
été consultées uniquement, sans changement de leurs choix.
Résultat : **139 tests du front réussis** et compilation `production,docker` réussie.

## D&D : affectation des résultats identiques

Les listes distinguent maintenant chaque occurrence par son numéro de tirage,
par exemple « 18 — tirage 1 » et « 18 — tirage 2 ». Elles proposent les tirages
libres et celui déjà affecté à la caractéristique courante. Une désélection libère
le tirage sans déplacer une autre occurrence de même valeur. La reprise d’une
fiche reconstruit les affectations à partir des scores et des dés sauvegardés ;
le corps envoyé au gestionnaire contient toujours uniquement les scores numériques
et les dés, sans identifiants d’affichage.

La vérification dans Chrome avec une fiche temporaire et un service simulé a
confirmé les deux occurrences de 18, leur retrait progressif, leur libération,
et l’enregistrement de deux scores de 18. Les **140 tests du front** et la
compilation `production,docker` réussissent. Une vérification ciblée de reprise
des scores sauvegardés réussit également.

## D&D : parcours avec origines regroupées

Les blocs « Options et règles de création » et « Choix déjà enregistrés » ont été
retirés. Un résumé Classe / Historique / Espèce / Alignement précède directement
« Étape X sur 5 ». La classe affiche ses formations d’armures et ses maîtrises
d’armes ; l’historique affiche ses trois caractéristiques et ses acquisitions.

L’étape « Maîtrises et don » réunit une ligne pour l’historique, une pour la classe
et une pour les expertises lorsqu’elles existent. L’étape « Équipement de départ »
réunit les deux lots et les éventuels outils à choisir. Les achats et le choix de
l’armure portée restent ensuite dans les finitions. Le guide D&D version 2 du
gestionnaire déclare maintenant ces regroupements et fournit directement `nextStep`.

Vérification dans Chrome avec un vrai gestionnaire lancé comme serveur Java
temporaire avec une base H2 en mémoire : roublard, historique
Criminel, compétences Acrobaties / Athlétisme / Perception / Persuasion,
expertises Acrobaties / Perception, lots A de classe et d’historique.
Les compétences, expertises et deux lots ont été enregistrés avec succès, avant
les caractéristiques ; la suite proposée est le choix de l’espèce. Les données
de la classe contiennent bien les armures légères, armes courantes et armes de
guerre Finesse ou Légères.

Les **145 tests du front** et la compilation `production,docker` réussissent.
Les tests couvrent aussi le résumé, l’aperçu d’historique, la conservation de la
saisie après un refus et l’absence de redemande des expertises dans les finitions.
Aucun personnage de l’utilisateur n’a été modifié.

## Source du parcours dans gestion-personnage

Le regroupement précédemment effectué dans le carnet est supprimé. Le domaine
du gestionnaire publie `MAITRISES_ORIGINES` puis `EQUIPEMENT_ORIGINES` dans les
origines, et détermine leur complétude. Son API fournit `workflowVersion: 2`,
les champs de chaque sous-étape et les sections des formulaires. Le carnet suit
ces informations, y compris un identifiant d’étape inconnu, au lieu de créer des
étapes virtuelles ou d’en recalculer la progression.

Les actions `choose-origin-proficiencies` et `choose-starting-equipment` regroupent
leurs écritures dans une seule mutation de création. Les tests HTTP vérifient
qu’un refus ne modifie ni les compétences, ni les lots, ni la version, et que
les champs étrangers au groupe sont refusés. Un parcours HTTP complet vérifie
les étapes publiées jusqu’à la finalisation. Les anciennes routes restent
disponibles pour les autres clients et les données sauvegardées restent lisibles.

La vérification commune confirme une version de création égale à 4 après les
quatre actions Classe / Historique / Maîtrises / Équipement, puis `nextStep:
ESPECE`, sans erreur de console. Les **206 tests du gestionnaire** et les
**145 tests du front** passent. Les libellés courts sont publiés par le
gestionnaire. Les serveurs et le navigateur temporaires ont été arrêtés.


## Anneau Unique : guide publié, version 2

Le service fournit les cinq groupes et toutes les sous-étapes, leurs titres,
consignes, actions disponibles et valeurs initiales. Le résumé affiche la culture,
la vocation, le niveau de vie, l’avantage culturel et les valeurs déjà calculées.
Les schémas contiennent les listes filtrées, les coûts et les variantes
conditionnelles ; le carnet n’applique plus ses règles locales à ce guide.
La compatibilité de présentation avec les anciens guides est conservée.

Vérification dans Chrome avec le front compilé et un vrai gestionnaire temporaire
sur H2 en mémoire : Hobbit de la Comté, profil 1, Discrétion favorite, Arcs et
Épées, particularités Joyeux / Rustique, âge 45, Champion, favorites Chasse /
Athlétisme et ennemi juré Orques. Le parcours atteint les dix points d’expérience
(Arcs 3 et Épées 2), les deux armes et objets utiles Corde / Pipe, la récompense
Dévastateur sur l’Arc et Maîtrise avec Chant / Connaissances. Le passage préalable
par Prouesse ne conserve pas le seuil masqué. Sindarin et un poney facultatifs
sont également enregistrés. La fiche est finalisée et consultable, sans erreur
de console. Les choix sauvegardés se réaffichent correctement lors d’un retour.

Le contrôle a repéré le message de liste vide avant le choix d’une récompense :
le service masque désormais la cible jusqu’au choix préalable. Un test API vérifie
cette condition. Les tests vérifient aussi un refus sans augmentation de version,
le bonus culturel des Rôdeurs, les équipements filtrés et la relecture de la fiche
persistée après finalisation. Les tests du carnet utilisent des choix et une étape
inconnus, sans catalogue local, pour vérifier que les métadonnées sont respectées.

Validation : **208 tests du gestionnaire**, **148 tests du carnet**, compilation
`production,docker` et paquet Java réussis. Les avertissements de taille de bundle,
de Quill et les diagnostics existants d’inventaire restent inchangés.
Aucun personnage utilisateur n’a été modifié. Les serveurs et le navigateur de
vérification temporaires ont été arrêtés.
