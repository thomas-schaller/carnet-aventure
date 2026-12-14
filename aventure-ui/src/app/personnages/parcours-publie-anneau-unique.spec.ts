import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FicheExterne } from './fiche-externe';
import { Action, Creation, Guide, Schema } from './gestion-personnage-api';
import { budgetPublie, schemaPublie } from './schema-publie';
import { corpsAction } from './origines-dnd';

const endpoint = 'http://localhost:8081/aventure/a/personnage/p/gestion-personnage/appeler';
const self = { href: '/api/v1/character-creations/c', method: 'GET' }, guideLien = { href: self.href + '/guide', method: 'GET' };
const schema: Schema = { type: 'object', required: ['vertu'], properties: { vertu: { type: 'object', required: ['vertu'], properties: {
  vertu: { type: 'string', title: 'Atout publié', enum: ['MASTERY', 'CHOIX_SERVICE'], 'x-labels': { MASTERY: 'Maîtrise publiée', CHOIX_SERVICE: 'Atout ajouté par le service' } },
  favorites: { type: 'array', title: 'Choix supplémentaires publiés', minItems: 2, maxItems: 2, 'x-choice-list': true, 'x-hidden': true, 'x-hidden-value': [], items: { type: 'string', enum: ['CHOIX_A', 'CHOIX_B'] } },
  seuil: { type: 'string', enum: ['CORPS'], 'x-hidden': true, 'x-hidden-value': null },
} } }, 'x-initial-values': { vertu: { vertu: 'CHOIX_SERVICE', favorites: [], seuil: null } }, 'x-variants': [
  { path: 'vertu.vertu', value: 'CHOIX_SERVICE', schema: { properties: { vertu: { required: ['vertu', 'favorites'], properties: { favorites: { 'x-hidden': false } } } } } },
] };
const action: Action = { id: 'choose-virtue', method: 'PUT', label: 'Action publiée', href: self.href + '/one-ring/preparation', defaults: { version: 7 }, available: true, requestSchema: schema };
const g: Guide = { system: 'THE_ONE_RING_2E', name: 'Anneau Unique', workflowVersion: 2, links: {}, actions: { 'choose-virtue': action }, limitations: [], steps: [
  { id: 'GROUPE_SERVICE', label: 'Groupe du service', actionIds: [], substeps: [{ id: 'CHOIX_SERVICE', label: 'Nouvelle étape publiée', description: 'Consigne fournie par le gestionnaire.', actionIds: ['choose-virtue'] }] },
], summary: [{ titre: 'Culture publiée', valeur: 'Culture personnalisée' }, { titre: 'Valeurs calculées', valeur: 'Endurance 21, Espoir 16' }] };
const c: Creation = { id: 'c', name: 'Bilbo', system: g.system, version: 7, status: 'DRAFT', links: { self, guide: guideLien }, actions: { 'choose-virtue': action }, nextStep: 'CHOIX_SERVICE', nextActionIds: ['choose-virtue'] };

describe('Parcours de l’Anneau Unique publié par le service', () => {
  let http: HttpTestingController;
  beforeEach(() => { TestBed.configureTestingModule({ imports: [FicheExterne], providers: [provideHttpClient(), provideHttpClientTesting()] }); http = TestBed.inject(HttpTestingController); });
  afterEach(() => http.verify());
  async function ouvrir() {
    const f = TestBed.createComponent(FicheExterne); f.componentRef.setInput('aventureId', 'a'); f.componentRef.setInput('systeme', 'ANNEAU_UNIQUE'); f.componentRef.setInput('personnage', { id: 'p', name: 'Bilbo', referenceFiche: { id: 'c' } }); f.detectChanges();
    http.expectOne(endpoint).flush(c); await Promise.resolve(); await Promise.resolve(); http.expectOne(endpoint).flush(g); await f.whenStable(); return f;
  }
  it('suit les groupes, titres, consignes, résumés et choix du service sans catalogue local', async () => {
    const f = await ouvrir(), comp = f.componentInstance, page = f.nativeElement as HTMLElement;
    expect(comp.parcoursAffiche()).toEqual(g.steps); expect(comp.etapeId()).toBe('CHOIX_SERVICE');
    expect(page.textContent).toContain('Étape 1 sur 1 : Groupe du service'); expect(page.textContent).toContain('Nouvelle étape publiée'); expect(page.textContent).toContain('Consigne fournie par le gestionnaire.');
    expect(page.querySelector('[aria-label="Résumé du personnage"]')?.textContent).toContain('Culture personnalisée');
    expect(comp.schema()?.properties?.['vertu'].properties?.['favorites']['x-hidden']).toBe(false);
    expect(comp.problemesChoix().join(' ')).toContain('exactement 2');
    comp.modifierSaisie({ vertu: { vertu: 'CHOIX_SERVICE', favorites: ['CHOIX_A', 'CHOIX_B'], seuil: 'CORPS' }, etranger: 'ignoré' }); await f.whenStable();
    expect(comp.choixValides()).toBe(true);
    const op = comp.executer(); const req = http.expectOne(endpoint);
    expect(req.request.body.body).toEqual({ version: 7, vertu: { vertu: 'CHOIX_SERVICE', favorites: ['CHOIX_A', 'CHOIX_B'], seuil: null } });
    req.flush({ detail: 'Refus expliqué par le service' }, { status: 422, statusText: 'Unprocessable Entity' }); await op; await f.whenStable();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('Refus expliqué par le service'); expect(comp.creation()?.version).toBe(7);
    expect(comp.saisie()['vertu']).toEqual({ vertu: 'CHOIX_SERVICE', favorites: ['CHOIX_A', 'CHOIX_B'], seuil: 'CORPS' });
  });
  it('applique les conditions publiées sans interpréter le nom de la vertu', () => {
    const premiere = schemaPublie(schema, { vertu: { vertu: 'CHOIX_SERVICE' } });
    const seconde = schemaPublie(schema, { vertu: { vertu: 'MASTERY', favorites: ['CHOIX_A', 'CHOIX_B'] } });
    expect(premiere.properties?.['vertu'].properties?.['favorites']['x-hidden']).toBe(false);
    expect(seconde.properties?.['vertu'].properties?.['favorites']['x-hidden']).toBe(true);
    expect(corpsAction(seconde, { vertu: { vertu: 'MASTERY', favorites: ['CHOIX_A', 'CHOIX_B'], seuil: 'CORPS' } })).toEqual({ vertu: { vertu: 'MASTERY', favorites: [], seuil: null } });
    expect(schema.properties?.['vertu'].properties?.['favorites']['x-hidden']).toBe(true);
  });
  it('additionne les coûts publiés et utilise le budget fourni par le service', () => {
    const couts: Schema = { 'x-budget': { title: 'Budget publié', path: 'decision.rangs', total: 17, costs: { PREMIER: { 1: 0, 2: 8 }, SECOND: { 1: 0, 3: 9 } } } };
    expect(budgetPublie(couts, { decision: { rangs: { PREMIER: 2, SECOND: 3 } } })).toEqual({ titre: 'Budget publié', depense: 17, budget: 17 });
    expect(budgetPublie(couts, { decision: { rangs: { PREMIER: 99 } } })?.depense).toBe(Infinity);
  });
});
