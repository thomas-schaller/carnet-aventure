import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FicheExterne } from './fiche-externe';
import { Action, Creation, Guide, Schema } from './gestion-personnage-api';
const MAITRISES_ORIGINES = 'MAITRISES_ORIGINES', EQUIPEMENT_ORIGINES = 'EQUIPEMENT_ORIGINES';
const endpoint = 'http://localhost:8081/aventure/a/personnage/p/gestion-personnage/appeler';
const self = { href: '/api/v1/character-creations/c', method: 'GET' }, guideLien = { href: self.href + '/guide', method: 'GET' };
const liste: Schema = { type: 'array', items: { type: 'string' } }, texte: Schema = { type: 'string' };
const a = (id: string, method: string, champ: string, schema: Schema): Action => ({ id, method, label: id, href: self.href + '/' + id, defaults: { version: 3 }, available: true, requestSchema: { type: 'object', required: [champ], properties: { [champ]: JSON.parse(JSON.stringify(schema)) as Schema } } });
const preparation: Schema = { type: 'object', properties: {
  capacites: { type: 'object', properties: { outilsHistorique: liste, outilsClasse: liste, expertises: liste, bottesArmes: liste } },
  dons: { type: 'array', items: { type: 'object', properties: { identifiant: texte, maitrises: liste } } },
  equipementClasse: texte, outilEquipementClasse: texte, outilEquipementHistorique: texte, armurePortee: texte,
} };
const actions: Record<string, Action> = {
  'choose-class': a('choose-class', 'PUT', 'characterClass', { type: 'string', enum: ['ROGUE'] }),
  'choose-background': a('choose-background', 'PUT', 'background', { type: 'string', enum: ['CRIMINEL', 'ARTISTE'] }),
  'choose-skills': a('choose-skills', 'PUT', 'competencesClasse', { type: 'object', properties: { competences: liste } }),
  'choose-background-equipment': a('choose-background-equipment', 'PUT', 'equipementHistorique', { type: 'object', properties: { option: texte } }),
  'save-preparation': a('save-preparation', 'PATCH', 'preparation', preparation),
};
const prepMaitrises: Schema = { type: 'object', properties: { capacites: { type: 'object', properties: { outilsHistorique: liste, outilsClasse: liste, expertises: liste } }, dons: { ...preparation.properties!['dons'], 'x-single-item': true } } };
const prepEquipement: Schema = { type: 'object', properties: { equipementClasse: texte, outilEquipementClasse: { ...texte, 'x-clear-when-hidden': true }, outilEquipementHistorique: { ...texte, 'x-clear-when-hidden': true } } };
actions['choose-origin-proficiencies'] = { ...a('choose-origin-proficiencies','PUT','preparation',prepMaitrises), requestSchema: JSON.parse(JSON.stringify({ type: 'object', required: ['competencesClasse','preparation'], properties: { competencesClasse: { type: 'object', properties: { competences: liste } }, preparation: prepMaitrises }, 'x-sections': [
  { id: 'historique', title: 'Historique — Criminel', fields: ['preparation.dons','preparation.capacites.outilsHistorique'], facts: [{ label: 'Don', values: ['VIGILANT'] }] },
  { id: 'classe', title: 'Classe — Roublard', fields: ['competencesClasse','preparation.capacites.outilsClasse'], facts: [] },
  { id: 'aptitudes', title: 'Expertises proposées par le service', fields: ['preparation.capacites.expertises'], facts: [] },
] })) as Schema };
actions['choose-starting-equipment'] = { ...a('choose-starting-equipment','PUT','preparation',prepEquipement), requestSchema: JSON.parse(JSON.stringify({ type: 'object', required: ['equipementHistorique','preparation'], properties: { equipementHistorique: { type: 'object', properties: { option: texte } }, preparation: prepEquipement }, 'x-sections': [
  { id: 'historique', title: 'Équipement de l’historique — Criminel', fields: ['equipementHistorique','preparation.outilEquipementHistorique'], facts: [] },
  { id: 'classe', title: 'Équipement de la classe — Roublard', fields: ['preparation.equipementClasse','preparation.outilEquipementClasse'], facts: [] },
] })) as Schema };
const classe = { identifiant: 'ROGUE', nom: 'Roublard', configuration: { formationsArmures: ['ARMURES_LEGERES'], maitrisesArmes: ['ARMES_COURANTES', 'ARMES_DE_GUERRE_FINESSE_OU_LEGERES'], outilsMaitrises: ['OUTILS_DE_VOLEUR'], nombreCompetences: 2, competencesProposees: ['ACROBATIES', 'PERCEPTION', 'ATHLETISME', 'DISCRETION'], choixOutils: { nombre: 0, categories: [] }, profilCapacites: { nombreExpertises: 2, nombreBottes: 2 }, equipementsProposes: [{ identifiant: 'A', objets: ['Dague'], piecesOr: 8 }] } };
const historique = { identifiant: 'CRIMINEL', nom: 'Criminel', abilities: ['DEXTERITE', 'CONSTITUTION', 'INTELLIGENCE'], configuration: { donOrigine: 'VIGILANT', competencesMaitrisees: ['DISCRETION'], outilsMaitrises: [], choixOutils: { nombre: 1, categories: ['JEUX'] }, equipementsProposes: [{ identifiant: 'A', objets: ['Pied-de-biche'], piecesOr: 16 }] } };
const g: Guide = { system: 'DND_2024', workflowVersion: 2, name: 'D&D', links: {}, actions, limitations: ['Détail technique du guide'], options: { classDefinitions: [classe], backgroundDefinitions: [historique, { ...historique, identifiant: 'ARTISTE', nom: 'Artiste', abilities: ['FORCE', 'DEXTERITE', 'CHARISME'] }], speciesDefinitions: [{ identifiant: 'HUMAN', nom: 'Humain' }], finalisation: { outilsParCategorie: { JEUX: ['JEU_DE_DES', 'JEU_DE_CARTES'] }, nomsAlignements: { NEUTRE: 'Neutre' } } }, steps: [
  { id: 'CLASSE', label: 'Classe', actionIds: ['choose-class'] },
  { id: 'ORIGINES', label: 'Origines', actionIds: [], substeps: [{ id: 'HISTORIQUE', label: 'Historique', actionIds: ['choose-background'], substeps: [
    { id: MAITRISES_ORIGINES, label: 'Maîtrises et don', actionIds: ['choose-origin-proficiencies'] }, { id: EQUIPEMENT_ORIGINES, label: 'Équipement de départ', actionIds: ['choose-starting-equipment'] },
  ] }] },
  { id: 'CARACTERISTIQUES', label: 'Caractéristiques', actionIds: [] }, { id: 'ALIGNEMENT', label: 'Alignement', actionIds: ['save-preparation'], fields: ['preparation.identite.alignement'] },
  { id: 'FINALISATION', label: 'Finaliser', actionIds: [], substeps: [{ id: 'APTITUDES_CLASSE', label: 'Aptitudes', actionIds: ['save-preparation'], fields: ['preparation.capacites.bottesArmes'] }, { id: 'EQUIPEMENT_CLASSE', label: 'Armure', actionIds: ['save-preparation'], fields: ['preparation.armurePortee'] }] },
] };
const c: Creation = { id: 'c', name: 'Arthur', system: 'DND_2024', version: 3, status: 'DRAFT', links: { self, guide: guideLien }, actions, nextStep: MAITRISES_ORIGINES, nextActionIds: ['choose-origin-proficiencies'], data: { origin: { characterClass: 'ROGUE', background: 'CRIMINEL', species: 'HUMAN' }, donnees: { classe, historique, preparation: { identite: { alignement: 'NEUTRE' }, capacites: {}, dons: [{ identifiant: 'VIGILANT' }] } } } };
const donneesMaitrises = { classe, historique, competencesClasse: ['ACROBATIES', 'PERCEPTION'], preparation: { identite: { alignement: 'NEUTRE' }, capacites: { outilsHistorique: ['JEU_DE_DES'], expertises: ['ACROBATIES', 'PERCEPTION'] }, dons: [{ identifiant: 'VIGILANT' }] } };
const version = (v: number, nextStep = MAITRISES_ORIGINES): Creation => ({ ...c, version: v, nextStep, actions: Object.fromEntries(Object.entries(actions).map(([id, op]) => [id, { ...op, defaults: { version: v } }])) });
describe('Origines D&D regroupées', () => {
  let http: HttpTestingController;
  beforeEach(() => { TestBed.configureTestingModule({ imports: [FicheExterne], providers: [provideHttpClient(), provideHttpClientTesting()] }); http = TestBed.inject(HttpTestingController); });
  afterEach(() => http.verify());
  async function ouvrir(creation = c, guide = g) {
    const f = TestBed.createComponent(FicheExterne); f.componentRef.setInput('aventureId', 'a'); f.componentRef.setInput('systeme', 'DND_5E_2024'); f.componentRef.setInput('personnage', { id: 'p', name: 'Arthur', referenceFiche: { id: 'c' } }); f.detectChanges();
    http.expectOne(endpoint).flush(creation); await Promise.resolve(); await Promise.resolve(); http.expectOne(endpoint).flush(guide); await f.whenStable(); return f;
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
  it('suit les sections publiées et transmet tout le groupe dans un appel atomique', async () => {
    const f = await ouvrir(), comp = f.componentInstance;
    expect(comp.etapeId()).toBe(MAITRISES_ORIGINES); expect(comp.parties().map(p => p.id)).toEqual(['historique', 'classe', 'aptitudes']);
    expect(f.nativeElement.textContent).toContain('Expertises proposées par le service');
    comp.modifierSaisie({ ...comp.saisie(), competencesClasse: { competences: ['ACROBATIES', 'PERCEPTION'] }, preparation: { ...(comp.saisie()['preparation'] as object), capacites: { outilsHistorique: ['JEU_DE_DES'], expertises: ['ACROBATIES', 'PERCEPTION'] } } }); await f.whenStable(); expect(comp.choixValides()).toBe(true);
    const op = comp.executer(); const groupe = http.expectOne(endpoint);
    expect(groupe.request.body.href).toBe(actions['choose-origin-proficiencies'].href);
    expect(groupe.request.body.body.version).toBe(3); expect(groupe.request.body.body.competencesClasse).toEqual({ competences: ['ACROBATIES', 'PERCEPTION'] });
    expect(groupe.request.body.body.preparation.capacites.expertises).toEqual(['ACROBATIES', 'PERCEPTION']);
    expect(groupe.request.body.body.preparation.identite).toBeUndefined();
    groupe.flush({ detail: 'Choix refusé' }, { status: 422, statusText: 'Unprocessable Entity' }); await op;
    expect(comp.creation()?.version).toBe(3); expect(comp.erreur()).toBe('Choix refusé'); expect(comp.saisie()['competencesClasse']).toEqual({ competences: ['ACROBATIES', 'PERCEPTION'] });
    const retry = comp.executer(); const requete = http.expectOne(endpoint); expect(requete.request.body.body.version).toBe(3);
    const suivante = { ...version(4,EQUIPEMENT_ORIGINES), data: { origin: { characterClass: 'ROGUE', background: 'CRIMINEL' }, donnees: donneesMaitrises } };
    requete.flush(suivante); await Promise.resolve(); await Promise.resolve(); http.expectOne(endpoint).flush(suivante);
    await Promise.resolve(); await Promise.resolve(); http.expectOne(endpoint).flush(g); await retry; await f.whenStable(); expect(comp.etapeId()).toBe(EQUIPEMENT_ORIGINES);
  });
  it('regroupe les équipements avant les caractéristiques sans redemander l’armure portée', async () => {
    const f = await ouvrir({ ...c, nextStep: EQUIPEMENT_ORIGINES, data: { origin: { characterClass: 'ROGUE', background: 'CRIMINEL' }, donnees: donneesMaitrises } }), comp = f.componentInstance; expect(comp.parties().map(p => p.id)).toEqual(['historique', 'classe']);
    comp.modifierSaisie({ ...comp.saisie(), equipementHistorique: { option: 'A' }, preparation: { ...(comp.saisie()['preparation'] as object), equipementClasse: 'A' } }); await f.whenStable(); expect(comp.choixValides()).toBe(true);
    const texte = f.nativeElement.querySelector('form').textContent; expect(texte).toContain('Pied-de-biche'); expect(texte).toContain('Dague'); expect(texte).not.toContain('Armure portée');
    const op = comp.executer(), equip = http.expectOne(endpoint);
    expect(equip.request.body.href).toBe(actions['choose-starting-equipment'].href);
    expect(equip.request.body.body).toEqual({ version: 3, equipementHistorique: { option: 'A' }, preparation: { equipementClasse: 'A', outilEquipementClasse: null, outilEquipementHistorique: null } });
    equip.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' }); await op;
  });
  it('ne redemande pas les expertises et outils regroupés dans les finitions', async () => {
    const f = await ouvrir({ ...c, nextStep: 'APTITUDES_CLASSE', data: { origin: { characterClass: 'ROGUE', background: 'CRIMINEL' }, donnees: { ...donneesMaitrises, equipementHistorique: historique.configuration.equipementsProposes[0], preparation: { ...donneesMaitrises.preparation, equipementClasse: 'A' } } } }); const cap = f.componentInstance.schema()?.properties?.['preparation']?.properties?.['capacites']?.properties;
    expect(cap?.['expertises']).toBeUndefined(); expect(cap?.['outilsClasse']).toBeUndefined(); expect(cap?.['bottesArmes']).toBeDefined();
  });
  it('suit une étape et un périmètre de champs nouveaux publiés par le service sans reconstruire le parcours', async () => {
    const guide: Guide = { ...g, steps: [{ id: 'ETAPE_LIBRE_SERVICE', label: 'Étape ajoutée par le service', actionIds: ['save-preparation'], fields: ['preparation.equipementClasse'] }] };
    const f = await ouvrir({ ...c, nextStep: 'ETAPE_LIBRE_SERVICE' }, guide), comp = f.componentInstance;
    expect(comp.parcoursAffiche().map(e => e.id)).toEqual(['ETAPE_LIBRE_SERVICE']);
    expect(f.nativeElement.textContent).toContain('Étape 1 sur 1 : Étape ajoutée par le service');
    expect(comp.schema()?.properties?.['preparation']?.properties?.['capacites']).toBeUndefined();
    comp.modifierSaisie({ ...comp.saisie(), preparation: { ...(comp.saisie()['preparation'] as object), equipementClasse: 'A' } });
    const op = comp.executer(), requete = http.expectOne(endpoint);
    expect(requete.request.body.body).toEqual({ version: 3, preparation: { equipementClasse: 'A' } });
    requete.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' }); await op;
  });
});
