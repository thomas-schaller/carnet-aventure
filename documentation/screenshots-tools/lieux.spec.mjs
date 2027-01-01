import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { systemes, mots, gestion } from './demo.mjs';

test('créer, consulter, déplacer et retirer un lieu sans retirer son parent', async ({ page }) => {
  const univers = { id: 'monde', nom: 'Monde de Brumeval', description: '', archive: false, presentation: [] };
  const lieux = [
    { id: 'region', universId: univers.id, parentId: null, nom: 'Région', type: 'Province', blocs: [] },
    { id: 'ville', universId: univers.id, parentId: 'region', nom: 'Brumeval', type: 'Ville', blocs: [
      { id: 'texte', type: 'TEXTE', texte: '<p>Une ville au bord de la rivière.</p>', image: null },
    ] },
  ];
  const base = '/api/univers/monde/lieux';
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
      if (path === base) return route.fulfill({ json: lieux.map(({ id, parentId, nom, type }) => ({ id, parentId, nom, type })) });
    }
    if (path === base && method === 'POST') {
      const saisie = route.request().postDataJSON();
      expect(saisie).toMatchObject({ nom: 'Port', parentId: 'region' });
      if (refus) { refus = false; return route.fulfill({ status: 503, body: 'Indisponible' }); }
      const lieu = { ...saisie, id: 'port', universId: univers.id };
      lieux.push(lieu);
      return route.fulfill({ status: 201, json: lieu });
    }
    if (path.startsWith(base + '/')) {
      const index = lieux.findIndex(l => l.id === path.slice(base.length + 1));
      if (index < 0) return route.fulfill({ status: 404 });
      if (method === 'GET') return route.fulfill({ json: lieux[index] });
      if (method === 'PUT') {
        Object.assign(lieux[index], route.request().postDataJSON());
        return route.fulfill({ json: lieux[index] });
      }
      if (method === 'DELETE') {
        expect(lieux.some(l => l.parentId === lieux[index].id)).toBe(false);
        lieux.splice(index, 1);
        return route.fulfill({ status: 204 });
      }
    }
    return route.fulfill({ status: 501, body: 'Route inattendue : ' + method + ' ' + path });
  });
  await page.goto('/univers');
  await page.getByRole('link', { name: 'Lieux', exact: true }).click();
  const arbre = page.getByRole('navigation', { name: 'Hiérarchie des lieux' });
  await arbre.getByRole('button', { name: 'Brumeval (Ville)' }).click();
  await expect(page.getByText('Une ville au bord de la rivière.')).toBeVisible();
  await page.screenshot({ path: fileURLToPath(new URL('../screenshots/univers-lieux.png', import.meta.url)), fullPage: true, animations: 'disabled' });
  await arbre.getByRole('button', { name: 'Région (Province)' }).click();
  await expect(page.getByRole('button', { name: 'Retirer', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Créer un sous-lieu' }).click();
  await page.getByLabel('Nom', { exact: true }).fill('Port');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Vos modifications sont conservées');
  await expect(page.getByLabel('Nom', { exact: true })).toHaveValue('Port');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(arbre.getByRole('button', { name: 'Port', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Modifier', exact: true }).click();
  await page.getByLabel('Parent', { exact: true }).click();
  await expect(page.getByRole('option', { name: 'Port', exact: true })).toHaveCount(0);
  await page.getByRole('option', { name: 'Aucun (racine)' }).click();
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Retirer', exact: true })).toBeEnabled();
  expect(lieux.find(l => l.id === 'port').parentId).toBeNull();
  await page.getByRole('button', { name: 'Retirer', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmer le retrait' }).click();
  await expect(arbre.getByRole('button', { name: 'Port', exact: true })).toHaveCount(0);
  await expect(arbre.getByRole('button', { name: 'Région (Province)' })).toBeVisible();
  expect(erreurs).toEqual([]);
});
