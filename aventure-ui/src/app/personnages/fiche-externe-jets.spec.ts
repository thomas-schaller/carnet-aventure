import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { FicheExterneCarnet } from './fiche-externe';

describe('Jets de jeu depuis une fiche du carnet', () => {
  const base = 'http://localhost:8081/aventure/a/personnage/p/gestion-personnage/appeler';
  const moteur = '/des/api/v1/rolls';

  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FicheExterneCarnet],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  async function ouvrir(systeme: 'DND_2024' | 'THE_ONE_RING_2E', fiche: Record<string, unknown>) {
    const fixture = TestBed.createComponent(FicheExterneCarnet);
    fixture.componentRef.setInput('aventureId', 'a');
    fixture.componentRef.setInput('systeme', systeme === 'DND_2024' ? 'DND_5E_2024' : 'ANNEAU_UNIQUE_V2');
    fixture.componentRef.setInput('personnage', { id: 'p', name: 'Arthur', referenceFiche: { id: 'c' } });
    fixture.detectChanges();
    http.expectOne(base).flush({
      id: 'c', name: 'Arthur', system: systeme, version: 3, status: 'FINALIZED',
      links: { sheet: { href: systeme === 'DND_2024' ? '/api/v1/dnd/character-sheets/c' : '/api/v1/one-ring/character-sheets/c', method: 'GET' } },
      actions: {}, nextActionIds: [],
    });
    await Promise.resolve();
    await Promise.resolve();
    http.expectOne(base).flush({ nom: 'Arthur', ...fiche });
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, host };
  }

  async function choisir(page: Awaited<ReturnType<typeof ouvrir>>, libelle: string) {
    const bouton = page.host.querySelector<HTMLButtonElement>('[aria-label="' + libelle + '"]');
    expect(bouton).not.toBeNull();
    bouton!.click();
    await page.fixture.whenStable();
  }

  function lancer(host: HTMLElement) {
    const bouton = host.querySelector<HTMLButtonElement>('app-test-personnage button');
    expect(bouton?.textContent).toContain('Lancer les dés');
    bouton!.click();
    const requete = http.expectOne(moteur);
    expect(requete.request.method).toBe('POST');
    return requete;
  }

  it.each([
    ['Test de caractéristique : Dextérité', 13],
    ['Test de compétence : Acrobaties', 17],
    ['Jet de sauvegarde : Dextérité', 15],
  ])('lance un d20 libre et affiche le bonus de la fiche : %s', async (libelle, total) => {
    const page = await ouvrir('DND_2024', {
      caracteristiques: { DEXTERITE: 16 },
      bonusCompetences: { ACROBATIES: 7 },
      jetsSauvegarde: { DEXTERITE: 5 },
    });
    await choisir(page, libelle);
    const requete = lancer(page.host);
    expect(requete.request.body).toEqual({ groups: [{ faces: 20, quantity: 1, modifier: 0 }] });
    requete.flush({ groups: [{ faces: 20, values: [10], modifier: 0, total: 10 }], total: 10 });
    await page.fixture.whenStable();
    expect(page.host.querySelector('.resultat')?.textContent).toContain('Total : ' + total);
    http.expectNone(req => req.method !== 'GET');
  });

  it('utilise le dé du Destin favorisé et les dés de maîtrise pour l’Anneau Unique', async () => {
    const page = await ouvrir('THE_ONE_RING_2E', {
      seuilsReussite: { corps: 14 },
      competences: { PRESENCE: 'APPRENTI' },
      favorites: ['PRESENCE'],
    });
    await choisir(page, 'Test de compétence : Presence');
    const req = lancer(page.host);
    expect(req.request.body).toEqual({ groups: [
      { faces: 12, quantity: 2, modifier: 0 },
      { faces: 6, quantity: 2, modifier: 0 },
    ] });
    req.flush({ groups: [
      { faces: 12, values: [11, 12], modifier: 0, total: 23 },
      { faces: 6, values: [6, 3], modifier: 0, total: 9 },
    ], total: 32 });
    await page.fixture.whenStable();
    expect(page.host.querySelector('.resultat')?.textContent).toContain('Gandalf');
    expect(page.host.querySelector('.resultat')?.textContent).toContain('Réussite automatique');
    http.expectNone(req => req.method !== 'GET');
  });

  it('permet de relancer après une erreur du moteur sans persister le jet', async () => {
    const page = await ouvrir('DND_2024', { caracteristiques: { FORCE: 18 } });
    await choisir(page, 'Test de caractéristique : Force');
    lancer(page.host).flush({}, { status: 503, statusText: 'Indisponible' });
    await page.fixture.whenStable();
    expect(page.host.querySelector('app-test-personnage [role="alert"]')?.textContent).toContain('réessayez');
    lancer(page.host).flush({ groups: [{ faces: 20, values: [15], modifier: 0, total: 15 }], total: 15 });
    await page.fixture.whenStable();
    expect(page.host.querySelector('.resultat')?.textContent).toContain('Total : 19');
    http.expectNone(req => req.method !== 'GET');
  });

  it('refuse un résultat qui ne correspond pas au groupe demandé', async () => {
    const page = await ouvrir('DND_2024', { caracteristiques: { FORCE: 18 } });
    await choisir(page, 'Test de caractéristique : Force');
    lancer(page.host).flush({groups: [{faces: 6, values: [5], modifier: 0, total: 5}], total: 5});
    await page.fixture.whenStable();
    expect(page.host.querySelector('app-test-personnage [role="alert"]')?.textContent).toContain('réessayez');
    expect(page.host.querySelector('.resultat')).toBeNull();
    http.expectNone(req => req.method !== 'GET');
  });

  it('annule la requête si la fiche est fermée', async () => {
    const page = await ouvrir('DND_2024', { caracteristiques: { FORCE: 18 } });
    await choisir(page, 'Test de caractéristique : Force');
    const requete = lancer(page.host);
    page.fixture.destroy();
    expect(requete.cancelled).toBe(true);
    http.expectNone(req => req.method !== 'GET');
  });
});
