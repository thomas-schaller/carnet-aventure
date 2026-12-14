import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FicheExterne } from './fiche-externe';
import { Action, Creation, Guide, Schema } from './gestion-personnage-api';
import { EQUIPEMENT_ORIGINES, MAITRISES_ORIGINES } from './origines-dnd';
const endpoint = 'http://localhost:8081/aventure/a/personnage/p/gestion-personnage/appeler';
const self = { href: '/api/v1/character-creations/c', method: 'GET' }, guideLien = { href: self.href + '/guide', method: 'GET' };
const liste: Schema = { type: 'array', items: { type: 'string' } }, texte: Schema = { type: 'string' };
const a = (id: string, method: string, champ: string, schema: Schema): Action => ({ id, method, label: id, href: self.href + '/' + id, defaults: { version: 3 }, available: true, requestSchema: { type: 'object', required: [champ], properties: { [champ]: JSON.parse(JSON.stringify(schema)) as Schema } } });
const preparation: Schema = { type: 'object', properties: {
  capacites: { type: 'object', properties: { outilsHistorique: liste, outilsClasse: liste, expertises: liste, bottesArmes: liste } },
  dons: { type: 'array', items: { type: 'object', properties: { identifiant: texte, maitrises: liste } } },
  equipementClasse: texte, outilEquipementClasse: texte, outilEquipementHistorique: texte, armurePortee: texte,
} };
const actions = {
  'choose-class': a('choose-class', 'PUT', 'characterClass', { type: 'string', enum: ['ROGUE'] }),
  'choose-background': a('choose-background', 'PUT', 'background', { type: 'string', enum: ['CRIMINEL', 'ARTISTE'] }),
  'choose-skills': a('choose-skills', 'PUT', 'competencesClasse', { type: 'object', properties: { competences: liste } }),
  'choose-background-equipment': a('choose-background-equipment', 'PUT', 'equipementHistorique', { type: 'object', properties: { option: texte } }),
  'save-preparation': a('save-preparation', 'PATCH', 'preparation', preparation),
};
const classe = { identifiant: 'ROGUE', nom: 'Roublard', configuration: { formationsArmures: ['ARMURES_LEGERES'], maitrisesArmes: ['ARMES_COURANTES', 'ARMES_DE_GUERRE_FINESSE_OU_LEGERES'], outilsMaitrises: ['OUTILS_DE_VOLEUR'], nombreCompetences: 2, competencesProposees: ['ACROBATIES', 'PERCEPTION', 'ATHLETISME', 'DISCRETION'], choixOutils: { nombre: 0, categories: [] }, profilCapacites: { nombreExpertises: 2, nombreBottes: 2 }, equipementsProposes: [{ identifiant: 'A', objets: ['Dague'], piecesOr: 8 }] } };
const historique = { identifiant: 'CRIMINEL', nom: 'Criminel', abilities: ['DEXTERITE', 'CONSTITUTION', 'INTELLIGENCE'], configuration: { donOrigine: 'VIGILANT', competencesMaitrisees: ['DISCRETION'], outilsMaitrises: [], choixOutils: { nombre: 1, categories: ['JEUX'] }, equipementsProposes: [{ identifiant: 'A', objets: ['Pied-de-biche'], piecesOr: 16 }] } };
const g: Guide = { system: 'DND_2024', name: 'D&D', links: {}, actions, limitations: ['Détail technique du guide'], options: { classDefinitions: [classe], backgroundDefinitions: [historique, { ...historique, identifiant: 'ARTISTE', nom: 'Artiste', abilities: ['FORCE', 'DEXTERITE', 'CHARISME'] }], speciesDefinitions: [{ identifiant: 'HUMAN', nom: 'Humain' }], finalisation: { outilsParCategorie: { JEUX: ['JEU_DE_DES', 'JEU_DE_CARTES'] }, nomsAlignements: { NEUTRE: 'Neutre' } } }, steps: [
  { id: 'CLASSE', label: 'Classe', actionIds: ['choose-class'] }, { id: 'HISTORIQUE', label: 'Historique', actionIds: ['choose-background'], substeps: [{ id: 'DON_HISTORIQUE', label: 'Don', actionIds: ['save-preparation'] }, { id: 'EQUIPEMENT_HISTORIQUE', label: 'Équipement', actionIds: ['choose-background-equipment'] }] },
  { id: 'CARACTERISTIQUES', label: 'Caractéristiques', actionIds: [] }, { id: 'ALIGNEMENT', label: 'Alignement', actionIds: ['save-preparation'] }, { id: 'COMPETENCES_CLASSE', label: 'Compétences', actionIds: ['choose-skills'] }, { id: 'APTITUDES_CLASSE', label: 'Aptitudes', actionIds: ['save-preparation'] }, { id: 'EQUIPEMENT_CLASSE', label: 'Équipement', actionIds: ['save-preparation'] },
] };
const c: Creation = { id: 'c', name: 'Arthur', system: 'DND_2024', version: 3, status: 'DRAFT', links: { self, guide: guideLien }, actions, nextStep: 'DON_HISTORIQUE', nextActionIds: ['save-preparation'], data: { origin: { characterClass: 'ROGUE', background: 'CRIMINEL', species: 'HUMAN' }, donnees: { classe, historique, preparation: { identite: { alignement: 'NEUTRE' }, capacites: {}, dons: [{ identifiant: 'VIGILANT' }] } } } };
const donneesMaitrises = { classe, historique, competencesClasse: ['ACROBATIES', 'PERCEPTION'], preparation: { identite: { alignement: 'NEUTRE' }, capacites: { outilsHistorique: ['JEU_DE_DES'], expertises: ['ACROBATIES', 'PERCEPTION'] }, dons: [{ identifiant: 'VIGILANT' }] } };
const version = (v: number, nextStep = 'DON_HISTORIQUE'): Creation => ({ ...c, version: v, nextStep, actions: Object.fromEntries(Object.entries(actions).map(([id, op]) => [id, { ...op, defaults: { version: v } }])) });
describe('Origines D&D regroupées', () => {
  let http: HttpTestingController;
  beforeEach(() => { TestBed.configureTestingModule({ imports: [FicheExterne], providers: [provideHttpClient(), provideHttpClientTesting()] }); http = TestBed.inject(HttpTestingController); });
  afterEach(() => http.verify());
  async function ouvrir(creation = c) {
    const f = TestBed.createComponent(FicheExterne); f.componentRef.setInput('aventureId', 'a'); f.componentRef.setInput('systeme', 'DND_5E_2024'); f.componentRef.setInput('personnage', { id: 'p', name: 'Arthur', referenceFiche: { id: 'c' } }); f.detectChanges();
    http.expectOne(endpoint).flush(creation); await Promise.resolve(); await Promise.resolve(); http.expectOne(endpoint).flush(g); await f.whenStable(); return f;
  }
  it('affiche le résumé et les maîtrises de classe puis les caractéristiques de l’historique choisi', async () => {
    const f = await ouvrir({ ...c, nextStep: 'CLASSE' }), page = f.nativeElement as HTMLElement;
    expect(page.textContent).not.toContain('Options et règles'); expect(page.textContent).not.toContain('Choix déjà enregistrés'); expect(page.textContent).not.toContain('Détail technique');
    const resume = page.querySelector('[aria-label="Résumé du personnage"]')?.textContent;
    for (const nom of ['Roublard', 'Criminel', 'Humain', 'Neutre']) expect(resume).toContain(nom);
    expect(page.querySelector('[aria-label="Détails du choix"]')?.textContent).toContain('Armures légères'); expect(page.querySelector('[aria-label="Détails du choix"]')?.textContent).toContain('Armes de guerre Finesse ou Légères');
    f.componentInstance.choisirEtape('HISTORIQUE'); await f.whenStable();
    const select = page.querySelector('form select') as HTMLSelectElement; select.value = select.options[2].value; select.dispatchEvent(new Event('change')); await f.whenStable();
    expect(page.querySelector('[aria-label="Détails du choix"]')?.textContent).toContain('Force, Dextérité, Charisme'); expect(page.querySelector('app-etapier-creation')?.textContent).toContain('Étape 2 sur 5');
  });
  it('garde la saisie après un refus partiel et poursuit avec les versions actualisées', async () => {
    const f = await ouvrir(), comp = f.componentInstance;
    expect(comp.etapeId()).toBe(MAITRISES_ORIGINES); expect(comp.parties().map(p => p.id)).toEqual(['historique', 'classe', 'aptitudes']);
    comp.modifierSaisie({ ...comp.saisie(), competencesClasse: { competences: ['ACROBATIES', 'PERCEPTION'] }, preparation: { ...(comp.saisie()['preparation'] as object), capacites: { outilsHistorique: ['JEU_DE_DES'], expertises: ['ACROBATIES', 'PERCEPTION'] } } }); await f.whenStable(); expect(comp.choixValides()).toBe(true);
    const op = comp.executer(); const classe = http.expectOne(endpoint); expect(classe.request.body.body).toEqual({ version: 3, competencesClasse: { competences: ['ACROBATIES', 'PERCEPTION'] } }); classe.flush(version(4)); await Promise.resolve(); await Promise.resolve();
    const patch = http.expectOne(endpoint); expect(patch.request.body.body.version).toBe(4); expect(patch.request.body.body.preparation.capacites.expertises).toEqual(['ACROBATIES', 'PERCEPTION']); patch.flush({ detail: 'Choix refusé' }, { status: 422, statusText: 'Unprocessable Entity' }); await op;
    expect(comp.creation()?.version).toBe(4); expect(comp.erreur()).toBe('Choix refusé'); expect(comp.information()).toContain('premiers choix'); expect(comp.saisie()['competencesClasse']).toEqual({ competences: ['ACROBATIES', 'PERCEPTION'] });
    const retry = comp.executer(); http.expectOne(endpoint).flush(version(5)); await Promise.resolve(); await Promise.resolve(); const suite = http.expectOne(endpoint); expect(suite.request.body.body.version).toBe(5); const suiteCreation = { ...version(6, 'EQUIPEMENT_HISTORIQUE'), data: { origin: { characterClass: 'ROGUE', background: 'CRIMINEL', species: 'HUMAN' }, donnees: donneesMaitrises } }; suite.flush(suiteCreation); await Promise.resolve(); await Promise.resolve();
    http.expectOne(endpoint).flush(suiteCreation); await Promise.resolve(); await Promise.resolve(); http.expectOne(endpoint).flush(g); await retry; await f.whenStable(); expect(comp.etapeId()).toBe(EQUIPEMENT_ORIGINES);
  });
  it('regroupe les équipements avant les caractéristiques sans redemander l’armure portée', async () => {
    const f = await ouvrir({ ...c, nextStep: 'EQUIPEMENT_HISTORIQUE', data: { origin: { characterClass: 'ROGUE', background: 'CRIMINEL' }, donnees: donneesMaitrises } }), comp = f.componentInstance; expect(comp.parties().map(p => p.id)).toEqual(['historique', 'classe']);
    comp.modifierSaisie({ ...comp.saisie(), equipementHistorique: { option: 'A' }, preparation: { ...(comp.saisie()['preparation'] as object), equipementClasse: 'A' } }); await f.whenStable(); expect(comp.choixValides()).toBe(true);
    const texte = f.nativeElement.querySelector('form').textContent; expect(texte).toContain('Pied-de-biche'); expect(texte).toContain('Dague'); expect(texte).not.toContain('Armure portée');
    const op = comp.executer(), equip = http.expectOne(endpoint); expect(equip.request.body.body).toEqual({ version: 3, equipementHistorique: { option: 'A' } }); equip.flush(version(4)); await Promise.resolve(); await Promise.resolve();
    const patch = http.expectOne(endpoint); expect(patch.request.body.body.version).toBe(4); expect(patch.request.body.body.preparation.equipementClasse).toBe('A'); expect(patch.request.body.body.preparation.outilEquipementHistorique).toBeNull(); patch.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' }); await op;
  });
  it('ne redemande pas les expertises et outils regroupés dans les finitions', async () => {
    const f = await ouvrir({ ...c, nextStep: 'APTITUDES_CLASSE', data: { origin: { characterClass: 'ROGUE', background: 'CRIMINEL' }, donnees: { ...donneesMaitrises, equipementHistorique: historique.configuration.equipementsProposes[0], preparation: { ...donneesMaitrises.preparation, equipementClasse: 'A' } } } }); const cap = f.componentInstance.schema()?.properties?.['preparation']?.properties?.['capacites']?.properties;
    expect(cap?.['expertises']).toBeUndefined(); expect(cap?.['outilsClasse']).toBeUndefined(); expect(cap?.['bottesArmes']).toBeDefined();
  });
});
