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

## Étapes suivantes
Présentation enrichie, encyclopédie, lieux, identités narratives, références/surcharges et promotion explicite, relations, calendriers et temps de l'aventure, monnaies/conversion. Report : conversion multisystème, graphes, cartes interactives, calendriers complexes, économie dynamique et intégration des monnaies aux inventaires.
