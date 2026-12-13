# ADR 0002 — Intégrer le service gestion-personnage via le backend du carnet

- Date : 2026-12-13
- Statut : Accepté et mis en œuvre.

## Décision

Le backend du carnet relaie les appels du navigateur au service indépendant
`gestion-personnage`. L’URL est configurable en interface et persistée, comme celle
du générateur de mots. `GET /api/v1` est le point d’entrée de découverte.
Les systèmes, étapes, options et schémas des actions sont publiés par ce service.
Le carnet suit les liens et conserve l’édition des créations dans son interface.
Les fiches finalisées sont consultables ; l’édition après finalisation attendra
une API correspondante dans le gestionnaire.

Le carnet possède uniquement la référence externe (UUID, système et service d’origine)
et les données narratives. Détacher une référence ne supprime pas la ressource externe.
Les données de fiche consultées sont des vues de lecture, jamais de nouvelles fiches
locales modifiables. Aucune migration des anciennes fiches n’est demandée : leurs tables
restent intactes et les personnages narratifs peuvent recevoir une nouvelle référence.
Un ancien PJ sans référence est relu comme PNJ ; un PJ rattaché exige toujours une fiche.

La résolution des actions reste dans le carnet. Elle lit une fiche finalisée à chaque
nouvelle commande et conserve les valeurs utilisées avec la référence et le résultat
historique. Le gestionnaire reste responsable des valeurs dérivées de fiche.
Les règles de jets restent locales. Une reprise d’une commande déjà enregistrée ne
consulte pas à nouveau la fiche et ne relance pas les dés.

## Conséquences

Les statuts et détails des erreurs métier externes sont préservés, y compris les
conflits de version. Les erreurs de transport ont un délai limité et sont signalées.
L’indisponibilité d’une fiche ne supprime ni son personnage narratif ni les entrées
historiques. Les opérations purement narratives restent indépendantes du service.
Les références gardent leur service d’origine après un changement d’URL globale.
La configuration ne déplace ni ne copie les fiches d’une base externe vers une autre.

L’ADR 0001 est désormais appliqué à la frontière HTTP, à la persistance des références
et à l’interface. Les anciens types de création locaux encore présents dans le domaine
ne sont plus utilisés par les routes de création ou de modification des fiches.
