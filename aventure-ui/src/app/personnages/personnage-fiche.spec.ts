import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PersonnageFiche } from './personnage-fiche';
import { DefinitionSysteme } from '../common/systeme-jeu.model';

const dnd: DefinitionSysteme = {
  id: 'DND_5E_2024', libelle: 'D&D 2024', caracteristiques: ['FORCE', 'DEXTERITE', 'CONSTITUTION', 'INTELLIGENCE', 'SAGESSE', 'CHARISME'], competences: ['ATHLETISME'],
  classes: [{ id: 'GUERRIER', libelle: 'Guerrier', deVie: 10, nombreCompetences: 2, competences: ['ATHLETISME'], sauvegardes: ['FORCE', 'CONSTITUTION'] }],
  origines: [{ id: 'SOLDAT', libelle: 'Soldat', caracteristiques: ['FORCE', 'DEXTERITE', 'CONSTITUTION'], competences: ['ATHLETISME', 'INTIMIDATION'], don: 'Attaquant sauvage' }],
  especes: ['NAIN'], langues: ['COMMUN', 'NAIN', 'ELFIQUE'],
};
const base = 'http://localhost:8081/aventure';

describe('PersonnageFiche creation', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [PersonnageFiche], providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  async function ouvrir(definition = dnd, fiche: unknown = null) {
    const fixture = TestBed.createComponent(PersonnageFiche);
    fixture.componentRef.setInput('aventureId', 'aventure-1');
    fixture.componentRef.setInput('definition', definition);
    fixture.componentRef.setInput('personnage', { id: 'personnage-1', name: 'Arthur', description: 'Roi', historique: '', inventaire: [], fiche });
    await fixture.whenStable();
    return fixture;
  }

  it('requires verification before finalizing and preserves class choices in the request', async () => {
    const fixture = await ouvrir();
    const form = fixture.componentInstance;
    form.identite.controls['classe'].setValue('GUERRIER');
    form.identite.controls['origine'].setValue('SOLDAT');
    form.identite.controls['espece'].setValue('NAIN');
    form.enregistrer(true);
    http.expectNone(`${base}/aventure-1/personnage/personnage-1/fiche`);
    form.verifier();
    const preview = http.expectOne(`${base}/fiches/apercu`);
    expect(preview.request.body.creation.identite.classe).toBe('GUERRIER');
    preview.flush({ ...preview.request.body, erreursCreation: [], valeursDerivees: { PV_INITIAUX: 13 } });
    form.enregistrer(true);
    form.enregistrer(true);
    const creation = http.expectOne(`${base}/aventure-1/personnage/personnage-1/fiche`);
    expect(creation.request.body.creationValidee).toBe(true);
    expect(creation.request.body.creation.identite.origine).toBe('SOLDAT');
    creation.flush(null);
  });

  it('blocks finalization on rule errors and invalidates the preview after any edit', async () => {
    const fixture = await ouvrir();
    const form = fixture.componentInstance;
    form.verifier();
    const request = http.expectOne(`${base}/fiches/apercu`);
    request.flush({ ...request.request.body, erreursCreation: ['Choisissez une classe.'] });
    form.enregistrer(true);
    http.expectNone(`${base}/aventure-1/personnage/personnage-1/fiche`);
    form.identite.controls['classe'].setValue('GUERRIER');
    expect(form.apercu()).toBeNull();
    form.verifier();
    const stale = http.expectOne(`${base}/fiches/apercu`);
    form.identite.controls['classe'].setValue('MAGICIEN');
    stale.flush({ ...stale.request.body, erreursCreation: [] });
    expect(form.apercu()).toBeNull();
  });

  it('preserves legacy values and retains draft choices after a save error', async () => {
    const fiche = { systemeJeu: 'DND_5E_2024', niveau: 3, caracteristiques: { FORCE: 16 }, competences: { ATHLETISME: 5 } };
    const fixture = await ouvrir(dnd, fiche);
    const form = fixture.componentInstance;
    form.identite.controls['classe'].setValue('GUERRIER');
    form.enregistrer();
    const request = http.expectOne(`${base}/aventure-1/personnage/personnage-1/fiche`);
    expect(request.request.body.niveau).toBe(3);
    expect(request.request.body.caracteristiques).toEqual({ FORCE: 16 });
    expect(request.request.body.creationValidee).toBe(false);
    request.flush('Erreur', { status: 500, statusText: 'Error' });
    expect(form.saving()).toBe(false);
    expect(form.error()).toBeTruthy();
    expect(form.identite.controls['classe'].value).toBe('GUERRIER');
    expect(fiche.caracteristiques.FORCE).toBe(16);
  });

  it('uses culture choices instead of a D&D class or a global level for the One Ring', async () => {
    const definition: DefinitionSysteme = {
      id: 'ANNEAU_UNIQUE_V2', libelle: 'Anneau Unique', caracteristiques: ['CORPS', 'COEUR', 'ESPRIT'],
      competences: ['ATHLETISME', 'ARCS', 'EPEES', 'HACHES', 'LANCES'],
      cultures: [{ id: 'BARDIDE', libelle: 'Bardides', attributs: [[5, 7, 2]], competences: { ATHLETISME: 1 }, favoris: ['ATHLETISME'], armes: ['ARCS', 'EPEES'], endurance: 20, espoir: 8, parade: 12 }],
      vocations: [{ id: 'CHAMPION', libelle: 'Champion', favoris: ['ATHLETISME', 'PRESENCE', 'CHASSE'] }],
    };
    const fixture = await ouvrir(definition);
    const form = fixture.componentInstance;
    expect(fixture.nativeElement.textContent).toContain('Culture héroïque');
    expect(fixture.nativeElement.querySelector('input[formControlName="niveau"]')).toBeNull();
    form.identite.controls['culture'].setValue('BARDIDE');
    await fixture.whenStable();
    form.choisirCulture();
    expect(form.scoresBase.getRawValue()).toEqual({ CORPS: 5, COEUR: 7, ESPRIT: 2 });
    expect(form.rangs.controls['ATHLETISME'].value).toBe(1);
    form.identite.controls['armePrincipale'].setValue('EPEES');
    form.identite.controls['armeSecondaire'].setValue('ARCS');
    form.choisirArmes();
    expect(form.selections.controls['armes'].value).toEqual(['EPEES', 'ARCS']);
    expect(form.rangs.controls['EPEES'].value).toBe(2);
    expect(form.rangs.controls['ARCS'].value).toBe(1);
  });
  it('shows automatic background skills and restricts class, species and expertise choices to their sources', async () => {
    const definition: DefinitionSysteme = {
      ...dnd, competences: ['ATHLETISME', 'INTIMIDATION', 'PERCEPTION', 'SURVIE', 'INTUITION', 'ARCANES'],
      classes: [{ id: 'GUERRIER', libelle: 'Guerrier', deVie: 10, nombreCompetences: 2,
        competences: ['ATHLETISME', 'PERCEPTION', 'SURVIE'], sauvegardes: ['FORCE', 'CONSTITUTION'] }],
      especes: ['ELFE', 'NAIN'], competencesEspeces: { ELFE: ['INTUITION', 'PERCEPTION', 'SURVIE'] },
    };
    const fixture = await ouvrir(definition);
    const form = fixture.componentInstance;
    form.identite.controls['classe'].setValue('GUERRIER');
    form.identite.controls['origine'].setValue('SOLDAT');
    form.identite.controls['espece'].setValue('ELFE');
    form.etape.set(1);
    await fixture.whenStable();
    expect(form.competencesHistorique()).toEqual(['ATHLETISME', 'INTIMIDATION']);
    expect(form.competencesClasseDisponibles()).toEqual(['PERCEPTION', 'SURVIE']);
    expect(fixture.nativeElement.textContent).toContain('Athlétisme — déjà acquise');
    form.selections.controls['competencesClasse'].setValue(['PERCEPTION', 'SURVIE']);
    expect(form.competencesEspeceDisponibles()).toEqual(['INTUITION']);
    form.selections.controls['competencesEspece'].setValue(['INTUITION']);
    expect(form.selectionPleine('competencesEspece', 'SURVIE', 1)).toBe(true);
    expect(form.maitrisesAcquises()).not.toContain('ARCANES');
    form.identite.controls['espece'].setValue('NAIN');
    form.choisirEspece();
    expect(form.selections.controls['competencesEspece'].value).toEqual([]);
    expect(form.competencesEspeceDisponibles()).toEqual([]);
  });

  it('tracks remaining experience, blocks overspending and clamps typed ranks to their cultural base', async () => {
    const definition: DefinitionSysteme = {
      id: 'ANNEAU_UNIQUE_V2', libelle: 'Anneau Unique', caracteristiques: ['CORPS', 'COEUR', 'ESPRIT'],
      competences: ['ATHLETISME', 'ARCS', 'EPEES', 'HACHES', 'LANCES'],
      cultures: [{ id: 'BARDIDE', libelle: 'Bardides', attributs: [[5, 7, 2], [4, 7, 3]], competences: { ATHLETISME: 1 }, favoris: ['ATHLETISME'], armes: ['ARCS', 'EPEES'], endurance: 20, espoir: 8, parade: 12 }],
    };
    const fixture = await ouvrir(definition);
    const form = fixture.componentInstance;
    form.identite.controls['culture'].setValue('BARDIDE');
    form.choisirCulture();
    form.identite.controls['armePrincipale'].setValue('EPEES');
    form.identite.controls['armeSecondaire'].setValue('ARCS');
    form.choisirArmes();
    form.etape.set(1);
    await fixture.whenStable();
    expect(form.repartitionCulture.value).toBe(0);
    expect(form.pointsRestants()).toBe(10);
    form.changerRang('ATHLETISME', 1);
    expect(form.pointsRestants()).toBe(8);
    form.changerRang('ATHLETISME', 1);
    expect(form.pointsRestants()).toBe(5);
    form.changerRang('ATHLETISME', 1);
    expect(form.pointsRestants()).toBe(0);
    form.changerRang('EPEES', 1);
    expect(form.rangs.controls['EPEES'].value).toBe(2);
    form.repartition(1);
    expect(form.scoresBase.getRawValue()).toEqual({ CORPS: 4, COEUR: 7, ESPRIT: 3 });
    expect(form.pointsRestants()).toBe(0);
    form.changerRang('ATHLETISME', -1);
    expect(form.pointsRestants()).toBe(5);
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('[data-competence="ATHLETISME"] input') as HTMLInputElement;
    expect(input.min).toBe('1');
    input.value = '0';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(form.rangs.controls['ATHLETISME'].value).toBe(1);
    expect(input.value).toBe('1');
    expect(form.pointsRestants()).toBe(10);
    input.value = '99';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(form.rangs.controls['ATHLETISME'].value).toBe(4);
    expect(form.pointsRestants()).toBe(0);
    expect(fixture.nativeElement.querySelector('[data-testid="budget-experience"]').textContent).toContain('0 points disponibles');
    const plus = fixture.nativeElement.querySelector('[aria-label="Augmenter Épées"]') as HTMLButtonElement;
    expect(plus.disabled).toBe(true);
    const baseRank = fixture.nativeElement.querySelector('[aria-label="Diminuer Épées"]') as HTMLButtonElement;
    expect(baseRank.disabled).toBe(true);
    fixture.componentRef.setInput('definition', { ...definition, cultures: [{ ...definition.cultures![0], id: 'DUNEDAIN', libelle: 'Rôdeurs du Nord' }] });
    await fixture.whenStable();
    form.identite.controls['culture'].setValue('DUNEDAIN');
    form.choisirCulture();
    form.ajustements.controls['CORPS'].setValue(1);
    form.corrigerAjustementCulture('CORPS');
    expect(form.bonusCultureRestant()).toBe(0);
    form.ajustements.controls['COEUR'].setValue(1);
    form.corrigerAjustementCulture('COEUR');
    expect(form.ajustements.controls['COEUR'].value).toBe(0);
    form.ajustements.controls['CORPS'].setValue(-1);
    form.corrigerAjustementCulture('CORPS');
    expect(form.ajustements.controls['CORPS'].value).toBe(0);
    expect(form.bonusCultureRestant()).toBe(1);
  });

});
