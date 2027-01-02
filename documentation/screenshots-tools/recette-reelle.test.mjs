import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

test('fiche intégrée et tests réels dans le journal', async ({ page, request }) => {
  const state = JSON.parse(readFileSync('/tmp/recette.json', 'utf8'));
  const route = '/aventure/' + state.aventure;
  const joueur = state.contexte.split('/').at(-1);
  await page.goto(route + '/personnages');
  await page.getByRole('tab', { name: /^Joueurs/ }).click();
  await page.getByRole('button', { name: 'Ouvrir la fiche' }).click();
  await expect(page.getByLabel('Fiche configurable')).toBeVisible();
  await expect(page.locator('app-test-personnage')).toHaveCount(0);
  await page.goto(route + '/journal');
  for (const id of ['caracteristique:FORCE', 'competence:EXPLORATION']) {
    const action = 'Recette navigateur ' + id;
    await page.getByRole('button', { name: 'Action d’un personnage' }).click();
    await page.locator('select[name="personnage"]').selectOption(joueur);
    await page.locator('textarea[name="action"]').fill(action);
    await page.locator('select[name="resolution"]').selectOption({ label: 'Résoudre un test avec le système de jeu' });
    await page.locator('select[name="test"]').selectOption(id);
    await page.getByRole('button', { name: 'Préparer le lancer de dés' }).click();
    const jet = page.locator('#panneau-des section[aria-label="Jet du personnage"]');
    await expect(jet).toBeVisible();
    const roll = page.waitForResponse(r => r.url().endsWith('/des/api/v1/rolls') && r.request().method() === 'POST');
    const save = page.waitForResponse(r => r.url().endsWith(route + '/journal') && r.request().method() === 'POST');
    await jet.getByRole('button', { name: 'Lancer les dés', exact: true }).click();
    expect((await roll).ok()).toBeTruthy();
    expect((await save).ok()).toBeTruthy();
    await page.reload();
    await expect(page.getByText(action, { exact: false }).first()).toBeVisible();
    const response = await request.get('/api' + route + '/journal');
    expect(response.ok()).toBeTruthy();
    const entries = (await response.json()).entrees.filter(e => e.donnees.action === action);
    expect(entries).toHaveLength(1);
    expect(entries[0].donnees.test).toBe(id);
    expect(entries[0].donnees.reussite).toMatch(/^(true|false)$/);
  }
});
