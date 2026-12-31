import { GenerateurMotsStore } from '../common/generateur-mots.store';
import { generateurMotsDisponible } from '../../testing/generateur-mots.stub';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ContexteDes } from '../des/contexte-des';
import type { RollResult } from '@thomas-schaller/dice-contracts';
import { Journal } from './journal';
import { AventureStore } from '../aventures/aventure.store';
import { Aventure } from '../common/aventure.model';
import { EntreeJournal, VueJournal } from '../common/journal.model';

const referenceFiche = { id: 'fiche-1', systemeJeu: 'DND_5E_2024' as const, urlService: 'http://fiches' };
const catalogue = { version: 12, tests: [{ id: 'test-opaque', libelle: 'Athlétisme', categorie: 'Compétence', options: [] }] };
const demande = { version: 12, test: 'test-opaque', options: {} };
const base = 'http://localhost:8081/aventure/a1/journal';
const entree = (type: EntreeJournal['type'], contenu: string, numeroScene = 1): EntreeJournal =>
  ({ id: crypto.randomUUID(), date: '2026-12-10T10:00:00Z', numeroScene, type, contenu, donnees: {} });
const vue = (entrees: EntreeJournal[] = [], numeroScene = 1, initialisee = true): VueJournal => {
  const historique = initialisee && !entrees.some(e => e.numeroScene === numeroScene && e.type === 'TEST_SCENE')
    ? [entree('TEST_SCENE', 'Début testé', numeroScene), ...entrees] : entrees;
  return { numeroScene, chaos: 5, entrees: historique,
    resume: historique.filter(e => e.numeroScene === numeroScene).map(e => `<p>${e.contenu}</p>`).join('') };
};

describe('Journal', () => {
  const selectedAventure = signal<Aventure | undefined>(undefined);
  const store = { selectedAventure, select: vi.fn(), loadAll: vi.fn() };
  let http: HttpTestingController;
  beforeEach(() => {
    vi.clearAllMocks();
    selectedAventure.set({ id: 'a1', titre: 'Voyage', notes: '', personnages: [
      { id: 'pj', name: 'Arthur', description: '', historique: '', inventaire: [], estJoueur: true, referenceFiche, fiche: { systemeJeu: 'DND_5E_2024', niveau: 1,
        caracteristiques: { FORCE: 16 }, competences: { ATHLETISME: 5 } } },
      { id: 'pnj', name: 'Merlin', description: '', historique: '', inventaire: [], estJoueur: false },
    ] });
    TestBed.configureTestingModule({ imports: [Journal], providers: [{ provide: GenerateurMotsStore, useValue: generateurMotsDisponible() },
      provideHttpClient(), provideHttpClientTesting(), { provide: AventureStore, useValue: store },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'a1' }) } } },
    ] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  async function ouvrir(initiale = vue()) {
    const fixture = TestBed.createComponent(Journal);
    http.expectOne(base).flush(initiale);
    await fixture.whenStable();
    return fixture;
  }
  it('explique la maîtrise manquante et conserve texte, dialogues et combat dans leur ordre', async () => {
    const fixture = TestBed.createComponent(Journal);
    const dialogue = { id: crypto.randomUUID(), type: 'DIALOGUE' as const, texte: 'Halte !', personnageId: 'pnj', nom: 'Inconnu' };
    const premier = entree('NOTE', 'Nous arrivons.');
    const parole = { ...entree('DIALOGUE', 'Halte !'), passage: dialogue };
    const combat = entree('NOTE', 'Le combat commence.');
    http.expectOne(base).flush(vue([premier, parole, combat]));
    await fixture.whenStable();
    const journal = fixture.componentInstance;
    journal.preparerScene();
    expect(journal.raisonCreation()).toContain('maîtrise');
    expect(journal.recitScene.slice(-3).map(p => p.texte)).toEqual(['Début testé\n\nNous arrivons.', 'Halte !', 'Le combat commence.']);
    journal.maitrise = 'MAITRISEE';
    expect(journal.raisonCreation()).toBe('');
    journal.creerScene();
    const creation = http.expectOne(base + '/scene');
    expect(creation.request.body.passages.slice(-3).map((p: {texte: string}) => p.texte)).toEqual(['Début testé\n\nNous arrivons.', 'Halte !', 'Le combat commence.']);
    creation.flush(vue([], 2, false));
  });

  it('réessaie le même passage sans changer l’identifiant même si le formulaire renouvelle son identifiant local', async () => {
    const fixture = TestBed.createComponent(Journal);
    http.expectOne(base).flush(vue());
    await fixture.whenStable();
    const passage = { id: crypto.randomUUID(), type: 'DIALOGUE' as const, texte: 'Bonjour', personnageId: 'pnj', nom: 'Inconnu' };
    fixture.componentInstance.enregistrerPassage(passage);
    const premier = http.expectOne(base); const id = premier.request.body.id;
    premier.flush('Indisponible', { status: 503, statusText: 'Unavailable' });
    fixture.componentInstance.enregistrerPassage({ ...passage, id: crypto.randomUUID(), nom: 'Merlin' });
    const reprise = http.expectOne(base);
    expect(reprise.request.body.id).toBe(id);
    reprise.flush(vue());
  });

  it('saves notes once, preserves failed input and retries with the same operation identifier', async () => {
    const fixture = await ouvrir();
    const component = fixture.componentInstance;
    expect(store.select).toHaveBeenCalledWith('a1');
    component.note = 'Le départ'; component.enregistrer('NOTE'); component.enregistrer('NOTE');
    const failed = http.expectOne(base);
    expect(failed.request.body).toMatchObject({ type: 'NOTE', contenu: 'Le départ', numeroScene: 1 });
    const id = failed.request.body.id;
    failed.flush(null, { status: 500, statusText: 'Error' });
    expect(component.note).toBe('Le départ'); expect(component.erreur()).toBeTruthy();
    component.enregistrer('NOTE');
    const retry = http.expectOne(base);
    expect(retry.request.body.id).toBe(id);
    retry.flush(vue([entree('NOTE', 'Le départ')]));
    await fixture.whenStable();
    expect(component.note).toBe('');
    expect(fixture.nativeElement.querySelector('ol').textContent).toContain('Le départ');
  });
  it('records oracle answers and both action modes with player characters only', async () => {
    const fixture = await ouvrir();
    const c = fixture.componentInstance;
    c.onglet.set('ORACLE'); await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('textarea[name="question"]')).toBeTruthy();
    c.question = 'Le pont est-il sûr ?'; c.probabilite = 'LIKELY'; c.enregistrer('ORACLE');
    const oracle = http.expectOne(base);
    expect(oracle.request.body).toMatchObject({ type: 'ORACLE', probabilite: 'LIKELY', contenu: c.question });
    oracle.flush(vue([entree('ORACLE', 'Le pont est-il sûr ? → OUI')]));
    c.onglet.set('ACTION_PJ'); await fixture.whenStable();
    const options = fixture.nativeElement.querySelector('select[name="personnage"]').textContent;
    expect(options).toContain('Arthur'); expect(options).toContain('Merlin');
    c.personnageId = 'pj'; c.choisirPersonnage(); c.action = 'Observe le pont'; c.formuleAction = '1d20'; c.enregistrer('ACTION_PJ');
    const recit = http.expectOne(base); expect(recit.request.body).toMatchObject({ personnageId: 'pj', resolution: false, formule: '1d20' }); recit.flush(vue());
    c.action = 'Escalade'; c.choisirResolution(true);
    http.expectOne(base + '/personnages/pj/tests').flush(catalogue);
    c.preparerJet(demande);
    const appel = http.expectOne(base + '/personnages/pj/tests/prepare');
    expect(appel.request.body).toEqual(demande);
    appel.flush({ version: 12, test: 'test-opaque', groupes: [{ faces: 20, quantity: 1 }] });
    const contexte = TestBed.inject(ContexteDes);
    const preparation = contexte.action()!;
    expect(preparation.request.groups).toEqual([{ faces: 20, quantity: 1, modifier: 0 }]);
    http.expectNone(base);
    contexte.recevoirAction(preparation.id, {groups: [{faces: 20, values: [10], modifier: 0, total: 10}], total: 10});
    const test = http.expectOne(base);
    expect(test.request.body).toMatchObject({ personnageId: 'pj', resolution: true, choix: demande, ficheId: 'fiche-1',
      desTest: [[10]] });
    expect(test.request.body.formule).toBeUndefined();
    const id = test.request.body.id;
    test.flush(null, {status: 503, statusText: 'Indisponible'});
    expect(contexte.action()?.resultat?.total).toBe(10);
    contexte.reessayerAction();
    const retry = http.expectOne(base);
    expect(retry.request.body.id).toBe(id);
    expect(retry.request.body.desTest).toEqual([[10]]);
    retry.flush(vue()); expect(contexte.action()).toBeNull();
    c.resolution = false; c.personnageId = 'pnj'; c.choisirPersonnage(); c.action = 'Merlin parle'; c.formuleAction = '';
    c.enregistrer('ACTION_PJ');
    const pnj = http.expectOne(base);
    expect(pnj.request.body).toMatchObject({personnageId: 'pnj', resolution: false});
    pnj.flush(vue());
  });
  it('uses the remote plan verbatim for a non-player character', async () => {
    selectedAventure.update(a => ({ ...a!, personnages: [{ id: 'pnj', name: 'Bilbo', description: '', historique: '', inventaire: [], estJoueur: false, referenceFiche }] }));
    const fixture = await ouvrir(); const c = fixture.componentInstance;
    c.personnageId = 'pnj'; c.choisirPersonnage(); c.choisirResolution(true);
    http.expectOne(base + '/personnages/pnj/tests').flush(catalogue);
    c.action = 'Grimper'; c.preparerJet(demande);
    http.expectOne(base + '/personnages/pnj/tests/prepare').flush({ version: 12, test: 'test-opaque',
      groupes: [{ faces: 12, quantity: 2 }, { faces: 6, quantity: 2 }] });
    const preparation = TestBed.inject(ContexteDes).action()!;
    expect(preparation.automatique).toBe(true);
    expect(preparation.request.groups).toEqual([{ faces: 12, quantity: 2, modifier: 0 }, { faces: 6, quantity: 2, modifier: 0 }]);
    http.expectNone(base);
    const contexte = TestBed.inject(ContexteDes);
    const resultat: RollResult = {groups: [{faces: 12, values: [5, 6], modifier: 0, total: 11},
      {faces: 6, values: [2, 3], modifier: 0, total: 5}], total: 16};
    contexte.recevoirAction(preparation.id, resultat);
    const enregistrement = http.expectOne(base);
    expect(enregistrement.request.body).toMatchObject({personnageId: 'pnj', choix: demande,
      desTest: [[5, 6], [2, 3]], id: preparation.id});
    enregistrement.flush(vue());
    contexte.recevoirAction(preparation.id, resultat);
    http.expectNone(base);
  });
  it('renders the shared form and disables mechanical actions without an external sheet', async () => {
    const fixture = await ouvrir(); const c = fixture.componentInstance;
    c.personnageId = 'pj'; c.choisirPersonnage(); c.choisirResolution(true); c.onglet.set('ACTION_PJ');
    http.expectOne(base + '/personnages/pj/tests').flush(catalogue);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-formulaire-test-personnage')).toBeTruthy();
    c.personnageId = 'pnj'; c.choisirPersonnage();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-formulaire-test-personnage')).toBeNull();
    http.expectNone(base + '/personnages/pnj/tests');
  });
  it('loads the catalogue automatically and only offers retry after a load failure', async () => {
    const fixture = await ouvrir();
    const c = fixture.componentInstance;
    const bouton = (libelle: string) => Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button')
    ).find(b => b.textContent?.trim() === libelle);
    c.onglet.set('ACTION_PJ');
    c.personnageId = 'pj'; c.choisirPersonnage(); c.choisirResolution(true);
    const chargement = http.expectOne(base + '/personnages/pj/tests');
    fixture.detectChanges();
    expect(bouton('Réessayer')).toBeUndefined();
    expect(bouton('Actualiser les tests')).toBeUndefined();
    chargement.flush(null, {status: 503, statusText: 'Indisponible'});
    await fixture.whenStable();
    expect(bouton('Réessayer')).toBeTruthy();
    bouton('Réessayer')!.click();
    http.expectOne(base + '/personnages/pj/tests').flush(catalogue);
    await fixture.whenStable();
    expect(bouton('Réessayer')).toBeUndefined();
    expect(bouton('Actualiser les tests')).toBeUndefined();
    expect(fixture.nativeElement.querySelector('app-formulaire-test-personnage')).toBeTruthy();
  });

  it('reloads a stale test catalogue before a new preparation', async () => {
    const fixture = await ouvrir();
    const c = fixture.componentInstance;
    c.personnageId = 'pj'; c.choisirPersonnage(); c.choisirResolution(true);
    http.expectOne(base + '/personnages/pj/tests').flush(catalogue);
    c.action = 'Grimper'; c.preparerJet(demande);
    http.expectOne(base + '/personnages/pj/tests/prepare').flush(null, {status: 409, statusText: 'Conflict'});
    http.expectOne(base + '/personnages/pj/tests').flush({...catalogue, version: 13});
    expect(c.catalogue()?.version).toBe(13);
    expect(c.action).toBe('Grimper');
    expect(TestBed.inject(ContexteDes).action()).toBeNull();
    http.expectNone(base);
  });

  it('uses the shared advanced options and preserves the form when a player cancels before rolling', async () => {
    const fixture = await ouvrir();
    const c = fixture.componentInstance;
    c.onglet.set('ACTION_PJ');
    c.personnageId = 'pj'; c.choisirPersonnage(); c.action = 'Grimper'; c.choisirResolution(true);
    http.expectOne(base + '/personnages/pj/tests').flush({
      version: 12, tests: [{...catalogue.tests[0], options: [
        {id: 'difficulte', libelle: 'Difficulté', type: 'integer', defaut: '15', choix: [
          {valeur: '15', libelle: 'Moyenne'}, {valeur: '20', libelle: 'Difficile'},
        ]},
        {id: 'modificateur', libelle: 'Bonus ou malus supplémentaire', type: 'integer', defaut: '0',
          choix: [], avancee: true},
      ]}],
    });
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const formulaire = element.querySelector<HTMLElement>('app-formulaire-test-personnage')!;
    const select = formulaire.querySelector<HTMLSelectElement>('select')!;
    const details = formulaire.querySelector<HTMLDetailsElement>('details')!;
    expect(select.value).toBe('15');
    expect(details.open).toBe(false);
    select.value = '20'; select.dispatchEvent(new Event('change'));
    details.open = true;
    const bonus = details.querySelector<HTMLInputElement>('input')!;
    bonus.value = '2'; bonus.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    const soumettre = () => formulaire.querySelector('form')!.dispatchEvent(new Event('submit', {cancelable: true}));
    soumettre();
    const preparation = http.expectOne(base + '/personnages/pj/tests/prepare');
    expect(preparation.request.body.options).toEqual({difficulte: '20', modificateur: '2'});
    preparation.flush({version: 12, test: 'test-opaque', groupes: [{faces: 20, quantity: 1}]});
    await fixture.whenStable();
    const annuler = Array.from(element.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Annuler la préparation');
    expect(annuler).toBeTruthy();
    annuler!.click();
    await fixture.whenStable();
    expect(TestBed.inject(ContexteDes).action()).toBeNull();
    expect(c.action).toBe('Grimper');
    expect(element.querySelector('app-formulaire-test-personnage')).toBe(formulaire);
    expect(select.value).toBe('20');
    expect(bonus.value).toBe('2');
    http.expectNone(base);
    soumettre();
    const nouvellePreparation = http.expectOne(base + '/personnages/pj/tests/prepare');
    expect(nouvellePreparation.request.body).toEqual(preparation.request.body);
    nouvellePreparation.flush({version: 12, test: 'test-opaque', groupes: [{faces: 20, quantity: 1}]});
  });

  it('keeps edited summaries on failure, creates the scene and lets the user read its archived entries', async () => {
    const historique = [entree('NOTE', 'Le départ')];
    const fixture = await ouvrir(vue(historique)); const c = fixture.componentInstance;
    c.preparerScene();
    await fixture.whenStable();
    expect(c.resumeScene).toContain('<p>Le départ</p>');
    expect(fixture.nativeElement.textContent).toContain('Relire et créer la scène 1');
    c.maitrise = 'MAITRISEE'; c.titreScene = 'Voyage'; c.resumeScene = '<p>Résumé réécrit</p>'; c.creerScene();
    const failed = http.expectOne(`${base}/scene`);
    expect(failed.request.body).toMatchObject({ titre: 'Voyage', description: '<p>Résumé réécrit</p>', numeroScene: 1, maitrise: 'MAITRISEE' });
    const id = failed.request.body.id;
    failed.flush(null, { status: 500, statusText: 'Error' });
    expect(c.apercu()).toBe(true); expect(c.resumeScene).toBe('<p>Résumé réécrit</p>');
    c.creerScene();
    const retry = http.expectOne(`${base}/scene`); expect(retry.request.body.id).toBe(id);
    retry.flush(vue([...historique, entree('CREATION_SCENE', 'Scène créée : Voyage')], 2, false));
    await fixture.whenStable();
    expect(store.loadAll).toHaveBeenCalledOnce(); expect(c.apercu()).toBe(false);
    expect(c.journal()?.numeroScene).toBe(2); expect(c.entreesAffichees()).toEqual([]);
    expect(fixture.nativeElement.querySelector('textarea[name="scenePrevue"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[aria-label="Outils du journal"]')).toBeNull();
    c.note = 'Pas encore'; c.enregistrer('NOTE'); c.preparerScene();
    http.expectNone(base); expect(c.apercu()).toBe(false);
    c.archive.set(1); await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('ol').textContent).toContain('Le départ');
    expect(fixture.nativeElement.querySelector('[aria-label="Outils du journal"]')).toBeNull();
  }, 15000);
  it('accepts an emptied rich-text summary and prevents creation without a title', async () => {
    const fixture = await ouvrir(); const c = fixture.componentInstance;
    c.preparerScene(); c.titreScene = '   '; c.creerScene();
    http.expectNone(`${base}/scene`);
    c.maitrise = 'MAITRISEE'; c.titreScene = 'Une scène'; c.resumeScene = null!; c.creerScene();
    const request = http.expectOne(`${base}/scene`);
    expect(request.request.body.description).toBe('');
    request.flush(vue([], 2, false));
  });
  it('requires initialization, keeps it visible on failure and replaces it with the other tools after success', async () => {
    const fixture = await ouvrir(vue([], 1, false)); const c = fixture.componentInstance;
    expect(fixture.nativeElement.querySelector('textarea[name="scenePrevue"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[aria-label="Choisir une action"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-labelledby="historique-titre"]')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Générer un événement aléatoire');
    expect(fixture.nativeElement.textContent).not.toContain('Préparer la création');
    c.note = 'Trop tôt'; c.enregistrer('NOTE'); c.enregistrer('EVENEMENT_ALEATOIRE'); c.preparerScene();
    c.titreScene = 'Scène'; c.creerScene();
    http.expectNone(base); http.expectNone(`${base}/scene`); expect(c.apercu()).toBe(false);
    c.scenePrevue = 'Entrer dans l’auberge'; c.enregistrer('TEST_SCENE');
    const failed = http.expectOne(base);
    expect(failed.request.body.type).toBe('TEST_SCENE');
    failed.flush(null, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    expect(c.scenePrevue).toBe('Entrer dans l’auberge'); expect(c.testEffectue()).toBe(false);
    expect(fixture.nativeElement.querySelector('textarea[name="scenePrevue"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[aria-label="Outils du journal"]')).toBeNull();
    c.enregistrer('TEST_SCENE');
    const test = http.expectOne(base); expect(test.request.body.id).toBe(failed.request.body.id);
    test.flush(vue([entree('TEST_SCENE', 'Scène interrompue'), entree('EVENEMENT_ALEATOIRE', 'Un danger apparaît')]));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('textarea[name="scenePrevue"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('#initialisation-titre')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Tester le début de scène');
    expect(fixture.nativeElement.querySelector('[aria-label="Outils du journal"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ol').textContent).toContain('Scène interrompue');
    c.enregistrer('TEST_SCENE'); http.expectNone(base);
    c.enregistrer('EVENEMENT_ALEATOIRE'); const evenement = http.expectOne(base);
    expect(evenement.request.body.type).toBe('EVENEMENT_ALEATOIRE'); evenement.flush(vue());
  });
  it('restores initialized tools on reload and still lets the user consult archives before initializing the next scene', async () => {
    const fixture = await ouvrir(vue());
    expect(fixture.nativeElement.querySelector('#initialisation-titre')).toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label="Outils du journal"]')).toBeTruthy();
    const c = fixture.componentInstance;
    c.charger(); http.expectOne(base).flush(vue([entree('TEST_SCENE', 'Ancienne scène')], 2, false));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('#initialisation-titre')).toBeTruthy();
    c.archive.set(1); await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('#initialisation-titre')).toBeNull();
    expect(fixture.nativeElement.querySelector('ol').textContent).toContain('Ancienne scène');
    c.archive.set(null); await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('#initialisation-titre')).toBeTruthy();
  });
  it('generates words before initialization and during scene review without replacing the edited summary', async () => {
    const fixture = await ouvrir(vue([], 1, false)); const c = fixture.componentInstance;
    expect(fixture.nativeElement.querySelector('app-mots-oracle')).toBeTruthy();
    c.genererMots({ tableMots: 'action1', secondeTableMots: 'action2' }, 'INITIALISATION');
    const premiere = http.expectOne(base);
    expect(premiere.request.body).toMatchObject({ type: 'MOTS', tableMots: 'action1', secondeTableMots: 'action2', contexteMots: 'INITIALISATION' });
    const mots = { ...entree('MOTS', 'Créer — Danger'), id: premiere.request.body.id, donnees: { contexte: 'INITIALISATION' } };
    premiere.flush(vue([mots], 1, false)); await fixture.whenStable();
    expect(c.testEffectue()).toBe(false); expect(fixture.nativeElement.textContent).toContain('Créer — Danger');
    c.scenePrevue = 'Partir'; c.enregistrer('TEST_SCENE');
    http.expectOne(base).flush(vue([mots, entree('TEST_SCENE', 'Prévue')]));
    c.preparerScene(); c.resumeScene = '<p>Mon résumé</p>';
    c.genererMots({ tableMots: 'description1', secondeTableMots: 'description2' }, 'CREATION_SCENE');
    const failed = http.expectOne(base); failed.flush(null, { status: 503, statusText: 'Unavailable' });
    expect(c.resumeScene).toBe('<p>Mon résumé</p>'); expect(c.apercu()).toBe(true);
    c.genererMots({ tableMots: 'description1', secondeTableMots: 'description2' }, 'CREATION_SCENE');
    const retry = http.expectOne(base); expect(retry.request.body.id).toBe(failed.request.body.id);
    retry.flush(vue([mots, entree('TEST_SCENE', 'Prévue'), { ...entree('MOTS', 'Sombre <tour>'), id: retry.request.body.id, donnees: { contexte: 'CREATION_SCENE' } }]));
    expect(c.resumeScene).toBe('<p>Mon résumé</p><p>Sombre &lt;tour&gt;</p>');
    c.creerScene(); http.expectNone(`${base}/scene`);
    c.maitrise = 'HORS_CONTROLE'; expect(c.chaosApres()).toBe(6);
    c.creerScene(); const creation = http.expectOne(`${base}/scene`);
    expect(creation.request.body.maitrise).toBe('HORS_CONTROLE');
    creation.flush({ ...vue([], 2, false), chaos: 6 });
    expect(c.journal()?.chaos).toBe(6); expect(c.maitrise).toBeNull();
  });

  it('retire le formulaire de dés mais conserve les anciens résultats', async () => {
    const fixture = await ouvrir(vue([entree('DES', '2d6+3 : 10')]));
    expect(fixture.componentInstance.outils.some(o => o.type === 'DES')).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('2d6+3 : 10');
  });

});
