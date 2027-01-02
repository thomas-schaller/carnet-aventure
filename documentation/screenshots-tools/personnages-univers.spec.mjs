import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { systemes, mots, gestion } from './demo.mjs';

test('consulter, créer, modifier et retirer une identité narrative', async ({ page }) => {
  const univers = { id: 'monde', nom: 'Monde de Brumeval', description: '', archive: false, presentation: [] };
  const personnages = [{
    id: 'alia', universId: univers.id, nom: 'Alia', portrait: null,
    description: [{ id: 'desc', type: 'TEXTE', texte: '<p>Une voyageuse de Brumeval.</p>', image: null }],
    biographie: [{ id: 'bio', type: 'TEXTE', texte: '<p>Elle a grandi près de la rivière.</p>', image: null }],
  }];
  const base = '/api/univers/monde/personnages';
  let refus = true;
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  await page.route('**/runtime-config.js', route => route.fulfill({
    contentType: 'application/javascript', body: "window.carnetConfig = { apiBaseUrl: '/api' };",
  }));
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    if (method === 'GET') {
      const reponses = { '/api/aventure/all': [], '/api/aventure/systemes-jeu': systemes,
        '/api/configuration/generateur-mots': mots, '/api/configuration/gestion-personnage': gestion,
        '/api/univers': [univers], '/api/univers/monde': univers };
      if (path in reponses) return route.fulfill({ json: reponses[path] });
      if (path === base) return route.fulfill({ json: personnages.map(({ id, nom }) => ({ id, nom })) });
    }
    if (path === base && method === 'POST') {
      const saisie = route.request().postDataJSON();
      expect(saisie.nom).toBe('Borin');
      if (refus) { refus = false; return route.fulfill({ status: 503, body: 'Indisponible' }); }
      const personnage = { ...saisie, id: 'borin', universId: univers.id };
      personnages.push(personnage);
      return route.fulfill({ status: 201, json: personnage });
    }
    if (path.startsWith(base + '/')) {
      const index = personnages.findIndex(p => p.id === path.slice(base.length + 1));
      if (index < 0) return route.fulfill({ status: 404 });
      if (method === 'GET') return route.fulfill({ json: personnages[index] });
      if (method === 'PUT') {
        Object.assign(personnages[index], route.request().postDataJSON());
        return route.fulfill({ json: personnages[index] });
      }
      if (method === 'DELETE') {
        personnages.splice(index, 1);
        return route.fulfill({ status: 204 });
      }
    }
    return route.fulfill({ status: 501, body: 'Route inattendue : ' + method + ' ' + path });
  });
  await page.goto('/univers');
  await page.getByRole('link', { name: 'Personnages de l’univers', exact: true }).click();
  const liste = page.getByRole('navigation', { name: 'Personnages de l’univers' });
  await liste.getByRole('button', { name: 'Alia', exact: true }).click();
  await expect(page.getByText('Une voyageuse de Brumeval.')).toBeVisible();
  await expect(page.getByText('Elle a grandi près de la rivière.')).toBeVisible();
  await page.screenshot({ path: fileURLToPath(new URL('../screenshots/univers-personnages.png', import.meta.url)), fullPage: true, animations: 'disabled' });
  await page.getByRole('button', { name: 'Créer un personnage' }).click();
  await page.getByLabel('Nom', { exact: true }).fill('Borin');
  await page.getByLabel(/Portrait facultatif/).setInputFiles({
    name: 'portrait.png', mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64'),
  });
  await expect(page.getByAltText('Portrait du personnage')).toBeVisible();
  const description = page.getByRole('region', { name: 'Description', exact: true });
  const biographie = page.getByRole('region', { name: 'Biographie de référence', exact: true });
  await description.getByRole('button', { name: 'Ajouter un texte' }).click();
  await description.locator('.ql-editor').fill('Un artisan.');
  await biographie.getByRole('button', { name: 'Ajouter un texte' }).click();
  await biographie.locator('.ql-editor').fill('Originaire du nord.');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Vos modifications sont conservées');
  await expect(page.getByLabel('Nom', { exact: true })).toHaveValue('Borin');
  await expect(description.locator('.ql-editor')).toContainText('Un artisan.');
  await expect(biographie.locator('.ql-editor')).toContainText('Originaire du nord.');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(liste.getByRole('button', { name: 'Borin', exact: true })).toBeEnabled();
  await expect(page.getByText('Un artisan.', { exact: true })).toBeVisible();
  await expect(page.getByText('Originaire du nord.', { exact: true })).toBeVisible();
  expect(personnages[1].portrait).toMatch(/^data:image\/png;base64,/);
  expect(personnages[1].description[0].texte.replace(/&nbsp;/g, ' ')).toContain('Un artisan.');
  expect(personnages[1].biographie[0].texte.replace(/&nbsp;/g, ' ')).toContain('Originaire du nord.');
  await page.getByRole('button', { name: 'Modifier', exact: true }).click();
  await page.getByLabel('Nom', { exact: true }).fill('Borin le Sage');
  await page.getByRole('button', { name: 'Retirer le portrait', exact: true }).click();
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(liste.getByRole('button', { name: 'Borin le Sage', exact: true })).toBeVisible();
  await expect(page.getByAltText('Portrait du personnage')).toHaveCount(0);
  expect(personnages[1].portrait).toBeNull();
  await page.getByRole('button', { name: 'Retirer', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmer le retrait' }).click();
  await expect(liste.getByRole('button', { name: 'Borin le Sage', exact: true })).toHaveCount(0);
  await expect(liste.getByRole('button', { name: 'Alia', exact: true })).toBeVisible();
  expect(erreurs).toEqual([]);
});
