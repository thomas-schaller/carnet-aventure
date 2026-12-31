import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { systemes, mots, gestion } from './demo.mjs';

const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';

test('rédiger, réessayer, illustrer et nommer un locuteur sans modifier ses dialogues historiques', async ({ page }) => {
  const personnage = { id: 'voyageur', name: 'Inconnu', description: 'Un voyageur encapuchonné', historique: '', inventaire: [], estJoueur: false, image, couleur: '#315b75' };
  const scene = { id: 'rencontre', numeroScene: 1, titre: 'La rencontre', description: '<p>La route du village.</p>', passages: [] };
  const aventure = { id: 'brume', titre: 'La route du village', chaosFactor: 5, systemeJeu: 'DND_5E_2024', personnages: [personnage], scenes: [scene], objectifs: [], communautes: [] };
  const journal = { numeroScene: 2, chaos: 5, resume: '<p>Le départ.</p>', entrees: [
    { id: 'debut', date: '2026-12-30T10:00:00Z', numeroScene: 2, type: 'TEST_SCENE', contenu: 'Le départ', donnees: {} },
  ] };
  const commandes = [];
  let refuser = true;
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  await page.route('**/runtime-config.js', route => route.fulfill({ contentType: 'application/javascript', body: "window.carnetConfig = { apiBaseUrl: '/api' };" }));
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    if (method === 'GET') {
      const reponses = { '/api/aventure/all': [aventure], '/api/aventure/systemes-jeu': systemes,
        '/api/configuration/generateur-mots': mots, '/api/configuration/gestion-personnage': gestion,
        '/api/aventure/brume/journal': journal, '/api/univers': [] };
      if (path in reponses) return route.fulfill({ json: reponses[path] });
    }
    if (method === 'POST' && path === '/api/aventure/brume/journal') {
      const commande = route.request().postDataJSON(); commandes.push(commande);
      if (refuser) { refuser = false; return route.fulfill({ status: 503, body: 'Sauvegarde temporairement indisponible.' }); }
      const passage = { ...commande.passage, id: commande.id, nom: commande.type === 'DIALOGUE' ? personnage.name : null };
      journal.entrees.push({ id: commande.id, date: '2026-12-30T10:01:00Z', numeroScene: 2, type: commande.type, contenu: passage.texte, donnees: {}, passage });
      return route.fulfill({ json: journal });
    }
    if (method === 'PUT' && path === '/api/aventure/brume/personnage/voyageur/nom') {
      personnage.name = route.request().postDataJSON().texte; return route.fulfill({ status: 200, body: '' });
    }
    if (method === 'PUT' && path === '/api/aventure/brume/personnage/voyageur/couleur') {
      personnage.couleur = route.request().postDataJSON().texte; return route.fulfill({ status: 200, body: '' });
    }
    if (method === 'PUT' && path === '/api/aventure/brume/scene/rencontre') {
      Object.assign(scene, route.request().postDataJSON()); return route.fulfill({ status: 200, body: '' });
    }
    return route.fulfill({ status: 501, body: `Route inattendue : ${method} ${path}` });
  });
  await page.goto('/aventure/brume/journal');
  await page.getByRole('button', { name: 'Dialogue ou description', exact: true }).click();
  const formulaire = page.locator('app-passage-form');
  await formulaire.getByLabel('Personnage qui parle').selectOption(personnage.id);
  await formulaire.getByLabel('Paroles du personnage').fill('La route est longue.');
  await formulaire.getByRole('button', { name: 'Ajouter le dialogue' }).click();
  await expect(page.getByRole('alert')).toContainText('temporairement indisponible');
  await expect(formulaire.getByLabel('Paroles du personnage')).toHaveValue('La route est longue.');
  await formulaire.getByRole('button', { name: 'Ajouter le dialogue' }).click();
  await expect(page.locator('ol app-passage-vue blockquote')).toHaveText('« - La route est longue. »');
  expect(commandes[0].id).toBe(commandes[1].id);
  expect(commandes[1].passage.personnageId).toBe(personnage.id);
  await formulaire.getByLabel('Type de passage').selectOption('DESCRIPTION');
  await formulaire.getByLabel('Description du lieu').fill('Le vieux pont enjambe une rivière paisible.');
  await formulaire.locator('input[type=file]').setInputFiles({ name: 'pont.png', mimeType: 'image/png', buffer: Buffer.from(image.split(',')[1], 'base64') });
  await expect(formulaire.locator('.description img')).toBeVisible();
  await formulaire.getByRole('button', { name: 'Ajouter la description' }).click();
  await expect(page.locator('ol .description img')).toBeVisible();
  await page.goto('/aventure/brume/personnages');
  await page.getByRole('button', { name: 'Cartes', exact: true }).click();
  await page.getByRole('button', { name: 'Nommer ou renommer le personnage' }).click();
  await page.getByLabel('Nom du personnage (vide : Inconnu)').fill('Éloi');
  await page.getByRole('button', { name: 'Enregistrer le nom', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Éloi', exact: true })).toBeVisible();
  await page.getByLabel('Couleur des dialogues').fill('#97524b');
  await expect(page.getByLabel('Couleur des dialogues')).toHaveValue('#97524b');
  await page.goto('/aventure/brume/journal');
  await expect(page.locator('ol .dialogue figcaption')).toHaveText('Inconnu');
  await expect(page.locator('ol .dialogue img')).toHaveAttribute('src', image);
  await expect(page.locator('ol .dialogue')).toHaveCSS('border-left-color', 'rgb(151, 82, 75)');
  await page.getByRole('button', { name: 'Dialogue ou description', exact: true }).click();
  await page.locator('app-passage-form').getByLabel('Personnage qui parle').selectOption(personnage.id);
  await page.locator('app-passage-form').getByLabel('Paroles du personnage').fill('Je m’appelle Éloi.');
  await page.locator('app-passage-form').getByRole('button', { name: 'Ajouter le dialogue' }).click();
  await expect(page.locator('ol .dialogue figcaption')).toHaveText(['Inconnu', 'Éloi']);
  scene.passages = journal.entrees.filter(e => e.passage).map(e => e.passage);
  await page.goto('/aventure/brume/scene/rencontre');
  await expect(page.locator('app-scene-details .dialogue figcaption')).toHaveText(['Inconnu', 'Éloi']);
  await expect(page.locator('app-scene-details .description img')).toBeVisible();
  await page.screenshot({ path: fileURLToPath(new URL('../screenshots/narration-scene.png', import.meta.url)), fullPage: true });
  await page.getByRole('button', { name: 'Modifier', exact: true }).click();
  await page.locator('app-passages-editor').getByRole('button', { name: 'Modifier le texte', exact: true }).first().click();
  await page.getByLabel('Texte du passage').fill('La route sera longue.');
  await page.getByRole('button', { name: 'Sauvegarder', exact: true }).click();
  await expect(page.locator('app-scene-details .dialogue figcaption')).toHaveText(['Inconnu', 'Éloi']);
  expect(scene.passages.find(p => p.type === 'DIALOGUE').nom).toBe('Inconnu');
  expect(scene.passages.find(p => p.type === 'DIALOGUE').texte).toBe('La route sera longue.');
  await page.getByRole('button', { name: 'Modifier', exact: true }).click();
  await expect(page.locator('app-scene-form > mat-card form > quill-editor')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ajouter un résumé à la suite', exact: true }).click();
  const editeur = page.locator('app-passages-editor quill-editor').last();
  await expect(editeur.locator('.ql-editor')).toHaveAttribute('contenteditable', 'true');
  const contenu = editeur.locator('.ql-editor');
  await contenu.click();
  await contenu.pressSequentially('Le combat commence.');
  await expect(contenu).toHaveText('Le combat commence.');
  // Replacer la sélection avant chaque format : la synchronisation du modèle peut la déplacer.
  async function selectionnerResume() {
    await contenu.press('Home');
    await contenu.press('Shift+End');
    await expect.poll(() => contenu.evaluate(element => element.ownerDocument.getSelection()?.toString())).toBe('Le combat commence.');
  }
  await selectionnerResume();
  await editeur.locator('button.ql-bold').click();
  await expect(editeur.locator('.ql-editor strong')).toContainText('Le combat');
  await selectionnerResume();
  await editeur.locator('button.ql-italic').click();
  await expect(editeur.locator('.ql-editor strong')).toContainText('Le combat');
  await expect(editeur.locator('.ql-editor em')).toContainText('Le combat');
  await editeur.locator('.ql-editor').press('ArrowRight');
  await editeur.locator('.ql-editor').press('End');
  const choixImage = page.waitForEvent('filechooser');
  await editeur.locator('button.ql-image').click();
  await (await choixImage).setFiles({ name: 'combat.png', mimeType: 'image/png', buffer: Buffer.from(image.split(',')[1], 'base64') });
  await expect(editeur.locator('.ql-editor img')).toBeVisible();
  await page.getByRole('button', { name: 'Sauvegarder', exact: true }).click();
  await expect(page.locator('app-scene-details .groupe-dialogues')).toHaveCount(2);
  await expect(page.locator('app-scene-details .ql-editor strong')).toContainText('Le combat');
  await expect(page.locator('app-scene-details .ql-editor em')).toContainText('Le combat');
  await expect(page.locator('app-scene-details .ql-editor img')).toBeVisible();
  expect(scene.passages.at(-1).texteRiche).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/aventure/brume/journal');
  await expect(page.locator('ol .dialogue figcaption')).toHaveText(['Inconnu', 'Éloi']);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: fileURLToPath(new URL('../screenshots/narration-mobile.png', import.meta.url)), fullPage: true });
  expect(erreurs).toEqual([]);
});
