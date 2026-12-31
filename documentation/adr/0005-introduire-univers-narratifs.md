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

## Étapes suivantes
Lieux, identités narratives, références/surcharges et promotion explicite, relations, calendriers et temps de l'aventure, monnaies/conversion. Report : conversion multisystème, graphes, cartes interactives, calendriers complexes, économie dynamique et intégration des monnaies aux inventaires.
