import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MotsOracle } from './mots-oracle';
import { GenerateurMotsStore } from './generateur-mots.store';

const base = 'http://localhost:8081/configuration/generateur-mots';
const disponible = { url: 'http://localhost:8080', disponible: true, tables: ['description donjon', 'noms'], message: 'Connexion réussie', dateTest: '2026-12-10T12:00:00Z' };

describe('Outils de génération de mots', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [MotsOracle], providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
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
  it('keeps configuration controls out of the tools and links to the settings page when the service is unavailable', async () => {
    const fixture = TestBed.createComponent(MotsOracle);
    http.expectOne(base).flush({ ...disponible, disponible: false, tables: [], message: 'Service indisponible' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('input[type="url"]')).toBeNull();
    expect(bouton(fixture.nativeElement, 'Enregistrer et tester')).toBeUndefined();
    expect(bouton(fixture.nativeElement, 'Générer deux mots').disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('a[href="/configuration"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('indisponible');
  });
  it('disables generation and offers configuration when the generator has no tables or stops responding', async () => {
    const fixture = TestBed.createComponent(MotsOracle);
    http.expectOne(base).flush({ ...disponible, tables: [], message: 'Connecté, aucune table disponible.' });
    await fixture.whenStable();
    expect(bouton(fixture.nativeElement, 'Générer deux mots').disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('aucune table');
    TestBed.inject(GenerateurMotsStore).signalerIndisponibilite('Service arrêté');
    await fixture.whenStable();
    expect(bouton(fixture.nativeElement, 'Générer deux mots').disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Service arrêté');
  });
});
