import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FicheExterne } from './fiche-externe';

const base = 'http://localhost:8081/aventure/a/personnage/p';
const self = { href: '/api/v1/character-creations/c', method: 'GET' };
const guideLien = { href: self.href + '/guide', method: 'GET' };
const action = { id: 'set-identity', label: 'Nommer le personnage', href: self.href + '/identity', method: 'PUT', defaults: { version: 3 }, available: true };
const creation = { id: 'c', name: 'Arthur', system: 'DND_2024', version: 3, status: 'DRAFT', links: { self, guide: guideLien }, actions: { 'set-identity': action }, nextActionIds: ['set-identity'], data: {} };
const guide = { system: 'DND_2024', name: 'D&D', links: {}, actions: { 'set-identity': { ...action, requestSchema: { type: 'object', properties: { name: { type: 'string' }, version: { type: 'integer' } } } } }, limitations: [], steps: [] };

describe('Fiche externe via le backend du carnet', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [FicheExterne], providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  async function ouvrir() {
    const fixture = TestBed.createComponent(FicheExterne);
    fixture.componentRef.setInput('aventureId', 'a'); fixture.componentRef.setInput('systeme', 'DND_5E_2024');
    fixture.componentRef.setInput('personnage', { id: 'p', name: 'Arthur', referenceFiche: { id: 'c', systemeJeu: 'DND_5E_2024', urlService: 'http://fiches' } });
    fixture.detectChanges();
    http.expectOne(base + '/gestion-personnage/appeler').flush(creation);
    await Promise.resolve(); await Promise.resolve();
    http.expectOne(base + '/gestion-personnage/appeler').flush(guide);
    await fixture.whenStable();
    return fixture;
  }
  it('modifies a draft with the published route and current version, preserving values on conflict', async () => {
    const fixture = await ouvrir(); const component = fixture.componentInstance;
    component.saisie.set({ name: 'Merlin', version: 1 });
    const operation = component.executer();
    const requete = http.expectOne(base + '/gestion-personnage/appeler');
    expect(requete.request.body).toEqual({ href: action.href, method: 'PUT', body: { name: 'Merlin', version: 3 } });
    requete.flush({ detail: 'Version périmée' }, { status: 409, statusText: 'Conflict' });
    await operation;
    expect(component.erreur()).toBe('Version périmée'); expect(component.saisie()['name']).toBe('Merlin');
    expect(component.busy()).toBe(false);
  });
  it('consults finalized sheets and offers no mutation action', async () => {
    const fixture = TestBed.createComponent(FicheExterne);
    fixture.componentRef.setInput('aventureId', 'a'); fixture.componentRef.setInput('systeme', 'DND_5E_2024');
    fixture.componentRef.setInput('personnage', { id: 'p', name: 'Arthur', referenceFiche: { id: 'c' } });
    fixture.detectChanges();
    const sheet = { href: '/api/v1/dnd/character-sheets/c', method: 'GET' };
    http.expectOne(base + '/gestion-personnage/appeler').flush({ ...creation, status: 'FINALIZED', actions: {}, links: { ...creation.links, sheet } });
    await Promise.resolve(); await Promise.resolve();
    const requete = http.expectOne(base + '/gestion-personnage/appeler'); expect(requete.request.body.href).toBe(sheet.href);
    requete.flush({ nom: 'Arthur', caracteristiques: { FORCE: 18 } }); await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Fiche finalisée');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });
});
