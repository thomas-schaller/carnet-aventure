import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MotsOracle } from './mots-oracle';
import { GenerateurMotsStore } from './generateur-mots.store';

const base = 'http://localhost:8081/configuration/generateur-mots';
const disponible = { url: 'http://localhost:8080', disponible: true, tables: ['description donjon', 'noms'], message: 'Connexion réussie', dateTest: '2026-12-10T12:00:00Z' };

describe('Configuration du générateur de mots', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [MotsOracle], providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  const bouton = (element: HTMLElement, texte: string) => Array.from(element.querySelectorAll('button')).find(b => b.textContent?.includes(texte))!;

  it('fetches the advertised tables once and emits the chosen names without a fixed list', async () => {
    const fixture = TestBed.createComponent(MotsOracle);
    http.expectOne(base).flush(disponible);
    await fixture.whenStable();
    const selects = fixture.nativeElement.querySelectorAll('select') as NodeListOf<HTMLSelectElement>;
    expect(Array.from(selects[0].options).map(o => o.value)).toEqual(disponible.tables);
    expect(selects[0].textContent).not.toContain('Actions');
    const emitted = vi.fn(); fixture.componentInstance.generer.subscribe(emitted);
    bouton(fixture.nativeElement, 'Générer deux mots').click();
    expect(emitted).toHaveBeenCalledWith({ tableMots: 'description donjon', secondeTableMots: 'noms' });
    const autre = TestBed.createComponent(MotsOracle); await autre.whenStable();
    http.expectNone(base);
    expect(autre.nativeElement.querySelectorAll('option').length).toBe(4);
  });
  it('saves and tests an edited URL, clears stale tables and restores generation after reconnecting', async () => {
    const fixture = TestBed.createComponent(MotsOracle);
    http.expectOne(base).flush(disponible); await fixture.whenStable();
    const configuration = TestBed.inject(GenerateurMotsStore);
    const input = fixture.nativeElement.querySelector('input[type="url"]') as HTMLInputElement;
    input.value = 'http://autre:9000'; input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(configuration.tables()).toEqual([]);
    expect(bouton(fixture.nativeElement, 'Générer deux mots').disabled).toBe(true);
    bouton(fixture.nativeElement, 'Enregistrer et tester').click();
    const failed = http.expectOne(`${base}/tester`);
    expect(failed.request.body).toEqual({ url: 'http://autre:9000' });
    failed.flush({ ...disponible, url: 'http://autre:9000', disponible: false, tables: [], message: 'Service introuvable (HTTP 404)' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('404');
    expect(bouton(fixture.nativeElement, 'Générer deux mots').disabled).toBe(true);
    bouton(fixture.nativeElement, 'Enregistrer et tester').click();
    http.expectOne(`${base}/tester`).flush({ ...disponible, url: 'http://autre:9000', tables: ['objets'] });
    await fixture.whenStable();
    expect(configuration.peutGenerer()).toBe(true);
    const emitted = vi.fn(); fixture.componentInstance.generer.subscribe(emitted);
    bouton(fixture.nativeElement, 'Générer deux mots').click();
    expect(emitted).toHaveBeenCalledWith({ tableMots: 'objets', secondeTableMots: 'objets' });
  });
  it('reports an empty or unavailable generator and keeps the address editable after API errors', async () => {
    const fixture = TestBed.createComponent(MotsOracle);
    http.expectOne(base).flush({ ...disponible, tables: [], message: 'Connecté, aucune table disponible.' });
    await fixture.whenStable();
    expect(bouton(fixture.nativeElement, 'Générer deux mots').disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('aucune table');
    bouton(fixture.nativeElement, 'Enregistrer et tester').click();
    http.expectOne(`${base}/tester`).flush('Adresse invalide', { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Adresse invalide');
    expect((fixture.nativeElement.querySelector('input') as HTMLInputElement).disabled).toBe(false);
    bouton(fixture.nativeElement, 'Enregistrer et tester').click();
    http.expectOne(`${base}/tester`).flush(disponible); await fixture.whenStable();
    TestBed.inject(GenerateurMotsStore).signalerIndisponibilite('Service arrêté');
    await fixture.whenStable();
    expect(bouton(fixture.nativeElement, 'Générer deux mots').disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Service arrêté');
  });
});
