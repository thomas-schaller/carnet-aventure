# ADR 0005 — Introduire les univers narratifs

## Statut
Accepté — décisions fonctionnelles ; implémentation progressive.

## Décision
- Carnet d’aventure possède les univers, réutilisables par plusieurs aventures. L'univers ne porte aucune référence à un système de jeu. L'aventure sélectionne indépendamment son univers (facultatif, notamment pour l'existant) et son système ; la fiche technique demeure monosystème et relève de gestion-personnage.
- L'univers est un référentiel narratif partagé et évolutif. L’enrichissement depuis une aventure est explicite. Les événements, états, relations locales et historiques des personnages ne sont jamais propagés automatiquement.
- Les éléments utilisés en aventure sont des références avec notes/descriptions locales. Pas de moteur générique de surcharge ni de versionnement complet.
- Encyclopédie hybride : présentation et catégories/articles personnalisables avec texte enrichi, images et liens ; lieux, personnages, calendriers et monnaies sont structurés. Divinités et organisations sont initialement des articles.
- Lieux hiérarchiques sans profondeur imposée, parent facultatif, même univers, aucun cycle.
- Personnages de l'univers : identité narrative distincte des personnages d'aventure et des fiches de jeu.
- Calendriers configurables (mois, jours, semaines, durées), plusieurs par univers, un calendrier facultatif par aventure ; date courante et dates de scènes locales.
- Monnaies configurables, unités et rapports de conversion fixes au sein d’une monnaie ; aucune intégration immédiate aux inventaires.
- Relations orientées personnalisables entre éléments ; relations locales séparées.

## Agrégats et invariants
Univers est un agrégat indépendant ; Aventure conserve uniquement une référence facultative universId. Les futurs lieux, personnages, articles, calendriers, monnaies et relations référencent le même univers par identifiant et peuvent former des agrégats distincts. Aucune duplication de la continuité d'aventure. Les références vers des éléments doivent respecter l'univers de l'aventure.

## Contrat métier commun avec Gestion-personnage

Les décisions suivantes sont validées conjointement avec l'[ADR-0027 de Gestion-personnage](https://github.com/thomas-schaller/gestion-personnage/blob/main/docs/adr/0027-systemes-et-regles-configurables.md) :

- Un univers ne référence aucun système de jeu, ni directement ni par une liste de compatibilité. Il peut être utilisé par plusieurs aventures ayant des systèmes différents.
- Une aventure référence indépendamment zéro ou un univers et exactement un système de jeu, identifié par l'identifiant stable fourni par Gestion-personnage.
- Un personnage d'univers est une identité narrative indépendante du système. Un personnage d'aventure peut référencer cette identité et, sous réserve des contraintes PJ/PNJ, une fiche de jeu distincte. Un historique, les relations locales et les états de jeu appartiennent à l'aventure ; leur partage n'est pas automatique. La promotion d'informations narratives vers l'univers reste explicite.
- Chaque fiche appartient à un seul système de jeu, sans conversion multisystème. Le Carnet contrôle la compatibilité du rattachement par identifiant de système ; la définition, les règles et les révisions de fiche relèvent de Gestion-personnage.
- Le Carnet possède l'univers, la narration, les aventures, le journal et l'oracle Mythic. Gestion-personnage possède les systèmes, leurs règles et les fiches ; il détermine et interprète les tests. Dice Roller effectue les tirages génériques. Aucune règle mécanique de personnage n'est dupliquée dans le Carnet.

Exemple : deux aventures dans la Terre du Milieu peuvent utiliser respectivement un système D20 et un système D6/D12, sans dupliquer l'univers ni partager automatiquement les historiques des personnages.

Voir également les ADR locales [0001](0001-separer-personnage-aventure-et-fiche-de-jeu.md) et [0004](0004-deleguer-resolution-tests-personnage.md). Ces invariants ne tranchent pas la question distincte de la réutilisation d'une même fiche entre plusieurs aventures utilisant le même système.

## Première livraison (#45)
Catalogue avec nom, description textuelle, création, modification et archivage réversible. L’archivage préserve les références existantes et interdit les nouvelles associations. Aucune suppression physique n’est proposée : pas d’orphelins ni de cascade. La colonne universId est nullable et gérée par la mise à jour de schéma existante. Aucune modification du schéma de gestion-personnage. Les anciennes aventures restent sans univers.

## Deuxième livraison (#52)
- La description textuelle historique reste une description courte, inchangée et visible. La présentation est une collection ordonnée de blocs distincts texte riche / image avec légende facultative ; aucune donnée de scène ni de personnage.
- Réutilisation de l’éditeur de passages Quill et de la vue des passages en mode documentaire, sans dialogues. Ajout, édition, remplacement d’image, déplacement, retrait, sauvegarde et annulation.
- Les images sont des blocs dédiés : PNG, JPEG ou WebP, 5 Mio maximum par image ; validation du format, contenu et taille comme pour les illustrations narratives. HTML nettoyé côté API ; pas d’images ni de contenu multimédia intégré au HTML. 100 blocs et 10 millions de caractères cumulés maximum.
- Nouvelle collection `univers_presentation` ; aucun changement destructif sur les descriptions existantes. Le catalogue HTTP reste léger ; le détail et la modification de la présentation utilisent des routes dédiées.

## Troisième livraison (#53)
- Catégories personnalisables à plat et articles indépendants, identifiés et rattachés à un univers ; chaque article appartient à une seule catégorie de cet univers, modifiable. Création, consultation et édition ; aucun effacement physique dans ce périmètre.
- Les articles réutilisent les blocs documentaires, leur validation, le nettoyage HTML et les composants d’édition/lecture de la présentation. Le catalogue des articles ne transporte que les titres et identifiants ; les images sont chargées dans le détail.
- Les URL relatives stables des articles permettent de créer des liens documentaires dans le texte enrichi, sans moteur de relations ni synchronisation avec les aventures.
- Tables distinctes pour catégories, articles et blocs ordonnés ; aucune migration destructive des univers existants.

## Quatrième livraison (#54)
- Lieu indépendant identifié par UUID, rattaché à un univers, avec nom obligatoire, type et parent facultatifs, et blocs documentaires ordonnés réutilisés. Aucun lien vers un système de jeu.
- Hiérarchie par identifiants, parcours itératif des ancêtres dans le cas d’utilisation ; rejet des cycles et des parents absents ou d’un autre univers. Déplacement par modification du parent. Retrait physique limité aux feuilles, sans cascade vers les sous-lieux. Les futures références structurées devront étendre cette protection avant leur introduction ; les liens HTML libres ne sont pas contrôlés.
- Tables `lieu` et `lieu_bloc`, projection légère pour la liste, index univers et parent ; pas d’association JPA récursive. Les invariants inter-lieux sont actuellement vérifiés dans la couche application, sans verrouillage concurrent ni clé étrangère parentale.
- API CRUD `/univers/{universId}/lieux`, nettoyage HTML commun ; interface Angular avec liste hiérarchique indentée, création de racine ou sous-lieu, édition documentaire, changement de parent et confirmation du retrait. Pas de carte interactive ni de repli des branches dans cette livraison.
- Tests domaine, application, persistance, API, Angular et scénario Playwright avec API simulée. Les suites Maven, Angular et Playwright sont vérifiées par les workflows CI et Documentation screenshots.

## Cinquième livraison (#55)
- Identité narrative UUID rattachée à un univers, nom obligatoire (255 caractères), portrait facultatif PNG/JPEG/WebP (5 Mio), description et biographie de référence sous forme de deux documents distincts et ordonnés. Réutilisation des validations, du nettoyage HTML et des composants documentaires. Les documents peuvent être vides.
- Aucun système, fiche technique, rôle PJ/PNJ, historique, inventaire ni état d’aventure. Aucun changement sur les personnages d’aventure ou Gestion-personnage.
- Tables `identite_narrative`, `identite_description` et `identite_biographie`, projection légère (identifiant et nom), API CRUD `/univers/{universId}/personnages` et page Angular accessible depuis l’univers. Le retrait est physique et limité au référentiel ; la protection des références structurées devra être ajoutée avant leur introduction. Pas de recadrage spécifique ni de propagation automatique.
- Tests domaine, application, JPA, API, Angular et Playwright avec API simulée.

## Étapes suivantes
Références/surcharges et promotion explicite, relations, calendriers et temps de l'aventure, monnaies/conversion. Report : conversion multisystème, graphes, cartes interactives, calendriers complexes, économie dynamique et intégration des monnaies aux inventaires.
