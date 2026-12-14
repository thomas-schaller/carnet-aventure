import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ConfigurationPage } from './configuration-page';
import { MotsOracle } from '../common/mots-oracle';
import { GenerateurMotsStore } from '../common/generateur-mots.store';
import { SystemesJeuStore } from '../common/systemes-jeu.store';

const base = 'http://localhost:8081';
const mots = { url: 'http://generateur:8080', disponible: true, tables: ['actions', 'noms'], message: 'Deux tables disponibles', dateTest: '2026-12-13T10:00:00Z' };
const personnages = { url: 'http://personnages:8080', disponible: true, message: 'Connexion réussie', dateTest: '2026-12-13T10:00:00Z' };
const definition = { id: 'DND_5E_2024', libelle: 'D&D', caracteristiques: [], competences: [] };

describe('Page de configuration des services', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ConfigurationPage, MotsOracle], providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
    ] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  async function ouvrir() {
    const fixture = TestBed.createComponent(ConfigurationPage);
    fixture.detectChanges();
    http.expectOne(base + '/configuration/gestion-personnage').flush(personnages);
    http.expectOne(base + '/configuration/generateur-mots').flush(mots);
    await fixture.whenStable();
    return fixture;
  }
  function section(element: HTMLElement, nom: string) { return element.querySelector<HTMLElement>(`section[aria-labelledby="configuration-${nom}-titre"]`)!; }
  function saisir(element: HTMLElement, url: string) {
    const input = element.querySelector<HTMLInputElement>('input[type="url"]')!;
    input.value = url; input.dispatchEvent(new Event('input'));
    return input;
  }
  it('loads both services without an adventure and refreshes the game systems after saving the character service', async () => {
    const fixture = await ouvrir();
    const gestion = section(fixture.nativeElement, 'personnage');
    expect(gestion.querySelector<HTMLInputElement>('input')!.value).toBe(personnages.url);
    expect(section(fixture.nativeElement, 'mots').querySelector<HTMLInputElement>('input')!.value).toBe(mots.url);
    expect(fixture.nativeElement.querySelector('a[href="/"]')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Retour aux aventures');
    saisir(gestion, 'http://nouveau:9000'); await fixture.whenStable();
    gestion.querySelector<HTMLButtonElement>('button')!.click();
    const requete = http.expectOne(base + '/configuration/gestion-personnage/tester');
    expect(requete.request.body).toEqual({ url: 'http://nouveau:9000' });
    requete.flush({ ...personnages, url: 'http://nouveau:9000' });
    http.expectOne(base + '/aventure/systemes-jeu').flush([definition]);
    await fixture.whenStable();
    expect(TestBed.inject(SystemesJeuStore).definitions()).toEqual([definition]);
  });
  it('applies saved word generator settings to the journal tools and keeps the active tables while editing a draft URL', async () => {
    const fixture = await ouvrir();
    const outils = TestBed.createComponent(MotsOracle); await outils.whenStable();
    http.expectNone(base + '/configuration/generateur-mots');
    const generateur = section(fixture.nativeElement, 'mots');
    saisir(generateur, 'http://mots:9000'); await fixture.whenStable();
    expect(TestBed.inject(GenerateurMotsStore).tables()).toEqual(mots.tables);
    generateur.querySelector<HTMLButtonElement>('button')!.click();
    const requete = http.expectOne(base + '/configuration/generateur-mots/tester');
    expect(requete.request.body).toEqual({ url: 'http://mots:9000' });
    requete.flush({ ...mots, url: 'http://mots:9000', tables: ['objets'] });
    await outils.whenStable();
    const options = outils.nativeElement.querySelectorAll('select:first-of-type option') as NodeListOf<HTMLOptionElement>;
    expect(Array.from(options).every(option => option.value === 'objets')).toBe(true);
    const emitted = vi.fn(); outils.componentInstance.generer.subscribe(emitted);
    outils.nativeElement.querySelector('button').click();
    expect(emitted).toHaveBeenCalledWith({ tableMots: 'objets', secondeTableMots: 'objets' });
  });
  it('shows connection errors and preserves the entered addresses so they can be corrected or retried', async () => {
    const fixture = await ouvrir();
    const generateur = section(fixture.nativeElement, 'mots');
    const input = saisir(generateur, 'http://absent:9000'); await fixture.whenStable();
    generateur.querySelector<HTMLButtonElement>('button')!.click();
    http.expectOne(base + '/configuration/generateur-mots/tester').flush({ ...mots, url: 'http://absent:9000', disponible: false, tables: [], message: 'Service introuvable (404)' });
    await fixture.whenStable();
    expect(generateur.querySelector('[role="alert"]')!.textContent).toContain('404');
    expect(input.value).toBe('http://absent:9000'); expect(input.disabled).toBe(false);
    generateur.querySelector<HTMLButtonElement>('button')!.click();
    http.expectOne(base + '/configuration/generateur-mots/tester').flush('Adresse invalide', { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();
    expect(generateur.querySelector('[role="alert"]')!.textContent).toContain('Adresse invalide');
    expect(input.value).toBe('http://absent:9000');
    const gestion = section(fixture.nativeElement, 'personnage');
    saisir(gestion, 'http://personnages-absent:9001'); await fixture.whenStable();
    gestion.querySelector<HTMLButtonElement>('button')!.click();
    http.expectOne(base + '/configuration/gestion-personnage/tester').flush('Gestionnaire indisponible', { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();
    expect(gestion.querySelector('[role="alert"]')!.textContent).toContain('Gestionnaire indisponible');
    expect(gestion.querySelector<HTMLInputElement>('input')!.value).toBe('http://personnages-absent:9001');
  });
  it('reports an unavailable character service even when saving the URL itself succeeds', async () => {
    const fixture = await ouvrir();
    const gestion = section(fixture.nativeElement, 'personnage');
    saisir(gestion, 'http://absent:9000'); await fixture.whenStable();
    gestion.querySelector<HTMLButtonElement>('button')!.click();
    http.expectOne(base + '/configuration/gestion-personnage/tester').flush({ ...personnages, url: 'http://absent:9000', disponible: false, message: 'Gestionnaire indisponible (404)' });
    http.expectOne(base + '/aventure/systemes-jeu').flush('Indisponible', { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();
    expect(gestion.querySelector('[role="alert"]')!.textContent).toContain('404');
    expect(gestion.querySelector<HTMLInputElement>('input')!.value).toBe('http://absent:9000');
    expect(TestBed.inject(SystemesJeuStore).definitions()).toEqual([]);
  });

});
