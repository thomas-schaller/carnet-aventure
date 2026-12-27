# Captures de documentation

Les captures présentent l’interface Angular réelle sur Chromium, à partir de réponses HTTP simulées. Aucun backend, base de données ou jeton d’accès applicatif n’est utilisé au moment de la capture. Les dépendances du frontend sont installées avec l’outil habituel du dépôt.

Depuis la racine du dépôt, après installation des prérequis Node :

```bash
(cd aventure-ui && npm ci) # NODE_AUTH_TOKEN requis pour GitHub Packages
cd documentation/screenshots-tools
npm ci
npx playwright install --with-deps chromium
npm run screenshots
```

Les PNG sont écrits dans `documentation/screenshots/`. Le serveur Angular temporaire est lancé par Playwright sur le port 4215 et arrêté automatiquement. Le workflow **Documentation screenshots** s’exécute sur les modifications du frontend, des scripts et sur demande (Actions → Run workflow). Sur une pull request, les images sont disponibles comme artefact ; sur main, une tâche séparée crée une branche de documentation et propose une pull request si les PNG ont changé. Les modifications d’images seules ne relancent pas ce workflow. La protection de main reste intacte ; fusionner la PR après les contrôles. Si la création automatique est refusée par GitHub, le résumé du workflow contient un lien vers la branche à proposer. Pour automatiser la création et le déclenchement de la CI de la PR, configurer si nécessaire le secret facultatif `SCREENSHOTS_PR_TOKEN` (jeton finement limité à ce dépôt, permissions Contents et Pull requests en lecture/écriture). Sans ce secret, le workflow utilise `GITHUB_TOKEN`.

Les scénarios de démonstration sont dans `demo.mjs`. Toute route API non prévue échoue explicitement : adapter les données de démonstration lorsque le contrat évolue.
