import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { aventures, journal, systemes, mots, gestion, fiche } from './demo.mjs';

test.beforeEach(async ({ page }) => {
  // Les requêtes API restent sur le serveur local Playwright et ne quittent jamais le navigateur.
  await page.route('**/runtime-config.js', route => route.fulfill({
    contentType: 'application/javascript', body: "window.carnetConfig = { apiBaseUrl: '/api' };",
  }));
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    let json;
    if (method === 'GET') {
      if (path === '/api/aventure/all') json = aventures;
      else if (path === '/api/aventure/systemes-jeu') json = systemes;
      else if (path === '/api/configuration/generateur-mots') json = mots;
      else if (path === '/api/configuration/gestion-personnage') json = gestion;
      else if (path === '/api/aventure/brume/journal') json = journal;
    } else if (method === 'POST' && path.endsWith('/gestion-personnage/appeler')) {
      json = fiche(route.request().postDataJSON().href);
    } else if (method === 'POST' && path === '/des/api/v1/rolls') {
      json = { groups: [{ faces: 6, values: [4], modifier: 0, total: 4 }], total: 4 };
    }
    if (json === undefined) {
      await route.fulfill({ status: 501, json: { detail: 'Route de démonstration non prévue : ' + method + ' ' + path } });
      throw new Error('Route de démonstration non prévue : ' + method + ' ' + path);
    }
    await route.fulfill({ json });
  });
  await page.route('http://localhost:8081/**', route => route.abort());
  await page.addInitScript(() => localStorage.setItem('carnet-theme', JSON.stringify({ palette: 'green', mode: 'light' })));
});

async function capture(page, name) {
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.screenshot({
    path: fileURLToPath(new URL('../screenshots/' + name + '.png', import.meta.url)),
    fullPage: true,
    animations: 'disabled',
  });
}

test('aventures, scènes et intrigues', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('mat-card-title').filter({ hasText: 'Les lanternes de Brumeval' })).toBeVisible();
  await expect(page.locator('mat-card-title').filter({ hasText: 'Au-delà des collines' })).toBeVisible();
  await capture(page, 'aventures');
  await page.goto('/aventure/brume');
  await expect(page.getByText('La tour abandonnée', { exact: true })).toBeVisible();
  await capture(page, 'scenes');
  await page.goto('/aventure/brume/scene/s2');
  await expect(page.getByText('Des traces récentes mènent à la porte de la tour.', { exact: true })).toBeVisible();
  await capture(page, 'scene-detail');
  await page.goto('/aventure/brume/intrigues');
  await expect(page.getByText('Découvrir l’origine des lanternes disparues', { exact: true })).toBeVisible();
  await capture(page, 'intrigues');
});

test('journal, oracle et panneau de dés', async ({ page }) => {
  await page.goto('/aventure/brume/journal');
  await expect(page.getByText('Élise suit les traces jusqu’à une clairière.', { exact: true })).toBeVisible();
  await capture(page, 'journal');
  await page.getByRole('button', { name: 'Question à l’oracle' }).click();
  await page.getByLabel('Question à réponse oui ou non').fill('La clairière est-elle habitée ?');
  await capture(page, 'oracle');
  // En mode Scènes, le jet est libre : aucune écriture de journal.
  await page.goto('/aventure/brume');
  await expect(page.getByText('La tour abandonnée', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Lanceur de dés' }).click();
  await expect(page.getByText('Lancer libre', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Lancer les dés' }).click();
  await expect(page.getByTestId('roll-total')).toHaveText('4');
  await capture(page, 'lanceur-des');
});

test('le résultat du test PJ affiche réellement la face du d20 après enregistrement', async ({ page }) => {
  const tests = '/api/aventure/brume/journal/personnages/elise/tests';
  page.setDefaultTimeout(10000);
  let lancers = 0;
  let ecritures = 0;
  await page.route('**' + tests, route => route.fulfill({
    json: { version: 1, tests: [{ id: 'opaque', libelle: 'Athlétisme', categorie: 'Compétence', options: [] }] },
  }));
  await page.route('**' + tests + '/prepare', route => route.fulfill({
    json: { version: 1, test: 'opaque', groupes: [{ faces: 20, quantity: 1 }] },
  }));
  await page.route('**/des/api/v1/rolls', async route => {
    lancers++;
    expect(route.request().postDataJSON().groups).toEqual([{ faces: 20, quantity: 1, modifier: 0 }]);
    await route.fulfill({ json: { groups: [{ faces: 20, values: [17], modifier: 0, total: 17 }], total: 17 } });
  });
  await page.route('**/api/aventure/brume/journal', async route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: journal });
    ecritures++;
    const commande = route.request().postDataJSON();
    expect(commande).toMatchObject({ type: 'ACTION_PJ', personnageId: 'elise', desTest: [[17]] });
    await route.fulfill({ json: { ...journal, entrees: [...journal.entrees, {
      id: commande.id, date: '2026-12-15T10:00:00Z', numeroScene: 3, type: 'ACTION_PJ',
      contenu: 'Élise franchit le mur.', donnees: {},
    }] } });
  });
  await page.goto('/aventure/brume/journal');
  console.log('Test PJ : journal chargé');
  await page.getByRole('button', { name: 'Action d’un personnage' }).click();
  console.log('Test PJ : onglet action ouvert');
  await page.locator('select[name="personnage"]').selectOption('elise');
  await page.locator('textarea[name="action"]').fill('Franchir le mur');
  await page.locator('select[name="resolution"]').selectOption({ label: 'Résoudre un test avec le système de jeu' });
  console.log('Test PJ : personnage et résolution sélectionnés');
  await page.getByRole('button', { name: 'Préparer le lancer de dés' }).click();
  console.log('Test PJ : préparation demandée');
  const panneau = page.locator('#panneau-des');
  await panneau.getByRole('button', { name: 'Lancer les dés', exact: true }).click();
  console.log('Test PJ : lancer demandé');
  await expect(page.getByText('Élise franchit le mur.', { exact: true })).toBeVisible();
  const face = panneau.locator('.resultat-personnage dice-face svg');
  await expect(face).toBeVisible();
  await expect(face.locator('text')).toHaveText('17');
  await panneau.getByRole('button', { name: 'Fermer le lanceur' }).click();
  await page.getByRole('button', { name: 'Lanceur de dés' }).click();
  await expect(face).toBeVisible();
  await expect(face.locator('text')).toHaveText('17');
  expect(lancers).toBe(1);
  expect(ecritures).toBe(1);
});

test('personnages, communautés et fiches des deux systèmes', async ({ page }) => {
  await page.goto('/aventure/brume/personnages');
  await expect(page.getByRole('tab', { name: /Non-joueurs/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Arden', exact: true })).toBeVisible();
  await capture(page, 'personnages-non-joueurs');
  await page.getByRole('tab', { name: /Communautés/ }).click();
  await expect(page.getByRole('heading', { name: 'Brumeval', exact: true })).toBeVisible();
  await capture(page, 'communautes');
  await page.getByRole('tab', { name: /^Joueurs/ }).click();
  await expect(page.getByRole('heading', { name: 'Élise Brume', exact: true })).toBeVisible();
  await capture(page, 'personnages-joueurs');
  await page.getByRole('button', { name: 'Ouvrir la fiche' }).click();
  await expect(page.getByRole('article', { name: 'Fiche D&D' })).toBeVisible();
  await capture(page, 'fiche-dnd');
  await page.goto('/aventure/collines/personnages');
  await page.getByRole('tab', { name: /^Joueurs/ }).click();
  await page.getByRole('button', { name: 'Ouvrir la fiche' }).click();
  await expect(page.getByRole('article', { name: 'Fiche Anneau Unique' })).toBeVisible();
  await capture(page, 'fiche-anneau-unique');
});

test('configuration des services', async ({ page }) => {
  await page.goto('/configuration');
  await expect(page.getByText('Connexion réussie · 4 tables disponibles', { exact: true })).toBeVisible();
  await expect(page.getByText('Connexion réussie', { exact: true })).toBeVisible();
  await capture(page, 'configuration');
});
