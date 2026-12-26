# ADR 0003 — Intégrer le lanceur de dés dans un panneau latéral

- Date : 2026-12-26
- Statut : Accepté et implémenté.

## Contexte

Le Journal dispose actuellement d'un onglet « Lancer les dés » permettant de saisir une formule et de conserver le détail du lancer. Le projet indépendant `dice-roller` fournit un composant Angular réutilisable `DiceRoller`. Le joueur doit pouvoir lancer les dés pendant la préparation et la rédaction d'une scène sans quitter sa vue.

## Décision

Utiliser un panneau latéral droit partagé entre les vues Journal et Scènes, qui coulisse avec sa languette en haut à droite. Ne pas l'afficher dans les autres vues. Conserver la configuration et le dernier résultat lors de la navigation entre ces deux vues. Supprimer l'ancien onglet de lancer du Journal. Ne pas ajouter d'onglet Historique : le Journal remplit déjà cette fonction.

Réutiliser `dice-ui` sans dupliquer les composants ni les règles de lancer. Le panneau appartient au carnet et hérite de son thème Angular Material via le contrat CSS public. Le composant reste indépendant d'Angular Material et des notions de scène et de journal. Le carnet utilise les bibliothèques compilées et HttpDiceRollerAdapter via le proxy de même origine décrit dans le README.

### Règles de persistance

| Vue | État de la scène consultée | Lancer | Enregistrement automatique |
| --- | --- | --- | --- |
| Journal | Active ou en préparation | Oui | Oui |
| Journal | Terminée ou absente | Oui | Non |
| Scènes | Tous les états, y compris aucune scène | Oui | Non |

Le test de début de scène ouvre la préparation enregistrable du Journal. Avant ce test, le panneau permet uniquement les lancers libres.

Dans la vue Scènes, notamment en édition, le joueur interprète librement le résultat et choisit comment l'exprimer dans le texte de la scène. Aucun événement de journal ni modification automatique du texte ne doit être produit.

Dans la vue Journal, conserver le détail des dés, les modificateurs et le total effectivement obtenus, associés à la scène concernée. Ne jamais relancer les dés pour enregistrer un résultat. Le backend du carnet contrôle l'éligibilité de la scène à la persistance. Le contexte de vue et la scène sont capturés au déclenchement du lancer pour éviter une attribution erronée lors d'une navigation asynchrone. Un échec de persistance laisse le résultat visible et signale l'échec.

Afficher dans le panneau une indication du mode : « Enregistrement · Scène N » ou « Lancer libre ». Cette indication relève du carnet, non de dice-ui.

## Séquence fonctionnelle

```mermaid
flowchart TD
    A[Lancer les dés] --> B[Capturer la vue et la scène]
    B --> C[Exécuter le lancer]
    C --> D{Lancer réussi ?}
    D -- Non --> E[Afficher erreur de lancer]
    D -- Oui --> F[Afficher le résultat]
    F --> G{Vue Journal ?}
    G -- Non --> H[Lancer libre : interprétation par le joueur]
    G -- Oui --> I{Scène active ou en préparation ?}
    I -- Non --> J[Résultat non enregistré]
    I -- Oui --> K[Demander la persistance du résultat]
    K --> L{Persistance réussie ?}
    L -- Oui --> M[Actualiser le journal]
    L -- Non --> N[Conserver le résultat et signaler erreur]
```

## Maquette

![Panneau latéral partagé — vue Journal](images/0003-panneau-lanceur-des.svg)

Maquette schématique adaptée à l'interface actuelle : pas d'onglet Historique, ni d'ancien onglet de lancer. Les formes de dés sont indicatives ; l'implémentation réutilisera les SVG réels de dice-ui. Dans la vue Scènes, le même panneau affiche « Lancer libre » et le texte de la scène reste sous le contrôle du joueur. Les dimensions et le comportement sur petit écran seront validés lors de l'intégration.

## Conséquences et validation

- Vérifier les versions Angular, les packages et le contrat de restitution du résultat.
- Tester l'ouverture et la fermeture du panneau, sa disponibilité dans les deux vues, le thème et la conservation de la configuration.
- Tester chaque ligne de la matrice de persistance, les changements de vue pendant un lancer et les erreurs réseau.
- Vérifier qu'un lancer libre ne déclenche aucune écriture et qu'un lancer éligible ne crée qu'un événement.
- Préserver les événements historiques et les autres actions du Journal, notamment l'oracle et les tests de scène.

Aucun changement des règles internes des oracles ou des actions de personnage n'est décidé par cet ADR.
