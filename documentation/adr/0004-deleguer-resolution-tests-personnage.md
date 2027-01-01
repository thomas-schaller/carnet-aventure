# ADR 0004 — Déléguer la résolution des tests de personnage

- Statut : Accepté (validation utilisateur), mise en œuvre en cours.
- Date : 2026-12-28
- Complète les ADR 0001, 0002 et 0003.
- Décision détaillée et audit inter-dépôts : [Gestion-personnage ADR-0026 (PR #19)](https://github.com/thomas-schaller/gestion-personnage/pull/19).

## Décision

Le Carnet n'est pas le moteur de règles D&D ou Anneau Unique. Le service Gestion-personnage
est propriétaire des règles, des fiches, de la détermination des tests disponibles, des options,
des dés nécessaires et de leur interprétation. Dice Roller effectue les tirages génériques.
Le Carnet garde l'oracle Mythic et les règles de préparation de scène, la narration, les personnages
de l'aventure et le journal.

Un personnage joueur ou non joueur peut effectuer des actions narratives sans fiche. Pour une
action nécessitant un test, une fiche finalisée est obligatoire. Le Carnet relaie le catalogue et
la préparation à Gestion-personnage ; le formulaire partagé ne connaît pas les systèmes de jeu.
Un PJ déclenche explicitement le lanceur de dés partagé ; un PNJ déclenche automatiquement le tirage.
Le même résultat brut est transmis à Gestion-personnage pour son interprétation, puis le Carnet
conserve un seul événement d'action. Le type historique `ACTION_PJ` est conservé en base ; les
événements déjà enregistrés restent lisibles, sans recalcul.

## Conséquences

- Supprimer du Carnet les règles locales de `ResolutionAction`, les associations caractéristiques/compétences,
  le calcul des seuils, les paramètres spécifiques dans le journal et les traductions mécaniques
  de fiches externes. Auditer et supprimer également le moteur de création historique et les tirages génériques redondants.
- Ne pas changer le fonctionnement Mythic dans cette migration.
- Conserver les identifiants historiques, la compatibilité des données et la protection contre
  les doubles enregistrements (même UUID, mêmes dés lors d'une reprise). Ne pas relancer en cas d'erreur.
- Pas de mode dégradé qui calcule localement si Gestion-personnage est indisponible : les
  actions narratives et la consultation historique restent possibles, le test mécanique est indisponible.

## Mise en œuvre

1. Gestion-personnage PR #19 : API et moteur serveur, indépendante du Carnet.
2. Adapter et publier les contrats et composants Angular de Gestion-personnage.
3. Adapter cette PR Carnet #43 au nouveau contrat, retirer les anciennes règles et vérifier les tests
   des deux systèmes ainsi que la rétrocompatibilité. Garder la PR en brouillon jusqu'à la validation.


### État de la migration dans la PR #43

- Packages 0.1.6 intégrés avec les métadonnées exactes publiées sur GitHub Packages.
- Catalogue, préparation et résolution délégués par le backend ; le formulaire partagé utilise le catalogue.
- Suppression du moteur de résolution des tests et des traductions mécaniques des fiches externes.
- Suppression du catalogue et du calcul de création historiques, des listes mécaniques locales et de la route de tirage de caractéristiques redondante. Les anciens objets de transfert sont conservés sans règles pour la compatibilité.
- Les anciens tirages libres par formule sont également délégués à Dice Roller. Le Carnet ne conserve que la notation et le contrôle de cohérence des valeurs. Mythic conserve ses tirages propres.

### Tests dans les fiches intégrées (après PR #65)

Les fiches intégrées au Carnet désactivent les tests avec `testsActifs=false` (personnage-ui 0.1.10). Les ports de tirage restent disponibles pour la création des personnages. Dans Gestion-personnage autonome, les tests restent accessibles. Dans le Carnet, le journal est le point d'entrée des tests : le backend transmet les dés bruts à Gestion-personnage et conserve son résultat interprété, sans recalcul local ni nouvel événement lors d'une reprise idempotente.
