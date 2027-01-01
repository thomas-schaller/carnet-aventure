import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FicheExterneCarnet } from './fiche-externe';
import { FicheExterne } from '@thomas-schaller/personnage-ui';
import { Action, Creation, Guide } from '@thomas-schaller/personnage-core';

const base = 'http://localhost:8081/aventure/a/personnage/p';
const self = { href: '/api/v1/character-creations/c', method: 'GET' };
const guideLien = { href: self.href + '/guide', method: 'GET' };
const action = {
  id: 'choose-class',
  label: 'Choisir une classe',
  href: self.href + '/class',
  method: 'PUT',
  defaults: { version: 3 },
  available: true,
};
const creation = {
  id: 'c',
  name: 'Arthur',
  system: 'DND_2024',
  version: 3,
  status: 'DRAFT',
  links: { self, guide: guideLien },
  actions: { 'choose-class': action },
  nextActionIds: ['choose-class'],
  data: {},
};
const guide = {
  system: 'DND_2024',
  name: 'D&D',
  links: {},
  actions: {
    'choose-class': {
      ...action,
      requestSchema: {
        type: 'object',
        properties: {
          characterClass: { type: 'string', enum: ['FIGHTER', 'WIZARD'] },
          version: { type: 'integer' },
        },
      },
    },
  },
  limitations: [],
  steps: [],
};

describe('Fiche externe publiée via les adaptateurs du carnet', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FicheExterneCarnet],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  const composant = (fixture: ComponentFixture<FicheExterneCarnet>): FicheExterne =>
    fixture.debugElement.query(By.directive(FicheExterne)).componentInstance;
  async function ouvrir(c: Creation = creation, g: Guide = guide, systeme: string = 'DND_2024') {
    const fixture = TestBed.createComponent(FicheExterneCarnet);
    fixture.componentRef.setInput('aventureId', 'a');
    fixture.componentRef.setInput('systeme', systeme);
    fixture.componentRef.setInput('personnage', { id: 'p', name: 'Arthur', referenceFiche: { id: 'c' } });
    fixture.detectChanges();
    http.expectOne(base + '/gestion-personnage/appeler').flush(c);
    await Promise.resolve();
    await Promise.resolve();
    http.expectOne(base + '/gestion-personnage/appeler').flush(g);
    await fixture.whenStable();
    return fixture;
  }
  it('creates the player only when attaching the sheet, then uses its contextual route', () => {
    const fixture = TestBed.createComponent(FicheExterneCarnet);
    fixture.componentRef.setInput('aventureId', 'a');
    fixture.componentRef.setInput('systeme', 'DND_2024');
    fixture.componentRef.setInput('personnage', { name: '' });
    fixture.componentRef.setInput('creationJoueur', true);
    const create = { id: 'create', href: '/api/v1/character-creations', method: 'POST' };
    const result = vi.fn();
    fixture.componentInstance.adapter.appeler(create, { name: 'Arthur' }).subscribe(result);
    http.expectOne('http://localhost:8081/gestion-personnage/appeler').flush(creation);
    const rattachement = http.expectOne('http://localhost:8081/aventure/a/personnage-joueur');
    expect(rattachement.request.body).toEqual({ creationId: 'c', nom: 'Arthur' });
    rattachement.flush({ id: 'p' });
    expect(result).toHaveBeenCalledWith(creation);
    fixture.componentInstance.adapter.appeler(self).subscribe();
    http.expectOne(base + '/gestion-personnage/appeler').flush(creation);
  });
  it('modifies a draft with the published route and current version, preserving values on conflict', async () => {
    const fixture = await ouvrir();
    const component = composant(fixture);
    component.saisie.set({ characterClass: 'WIZARD', version: 1 });
    const operation = component.executer();
    const requete = http.expectOne(base + '/gestion-personnage/appeler');
    expect(requete.request.body).toEqual({
      href: action.href,
      method: 'PUT',
      body: { characterClass: 'WIZARD', version: 3 },
    });
    requete.flush({ detail: 'Version périmée' }, { status: 409, statusText: 'Conflict' });
    await operation;
    expect(component.erreur()).toBe('Version périmée');
    expect(component.saisie()['characterClass']).toBe('WIZARD');
    expect(component.busy()).toBe(false);
  });
  it('consults finalized sheets and offers one inventory for the carnet', async () => {
    const fixture = TestBed.createComponent(FicheExterneCarnet);
    fixture.componentRef.setInput('aventureId', 'a');
    fixture.componentRef.setInput('systeme', 'DND_2024');
    fixture.componentRef.setInput('personnage', { id: 'p', name: 'Arthur', referenceFiche: { id: 'c' } });
    fixture.detectChanges();
    const sheet = { href: '/api/v1/dnd/character-sheets/c', method: 'GET' };
    http.expectOne(base + '/gestion-personnage/appeler').flush({
      ...creation,
      status: 'FINALIZED',
      actions: {},
      links: { ...creation.links, sheet },
    });
    await Promise.resolve();
    await Promise.resolve();
    const requete = http.expectOne(base + '/gestion-personnage/appeler');
    expect(requete.request.body.href).toBe(sheet.href);
    requete.flush({ nom: 'Arthur', caracteristiques: { FORCE: 18 } });
    await fixture.whenStable();
    http.expectNone(r => r.url === base + '/gestion-personnage/appeler'
      && r.body.href === self.href + '/tests');
    expect(fixture.nativeElement.querySelector('.bouton-jet')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-test-personnage')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Fiche finalisée');
    expect(fixture.nativeElement.querySelectorAll('.inventaire')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('Ajouter à l’inventaire');
  });
  const nomsCaracteristiques = [
    'FORCE',
    'DEXTERITE',
    'CONSTITUTION',
    'INTELLIGENCE',
    'SAGESSE',
    'CHARISME',
  ];
  const repartition: Action = {
    ...action,
    id: 'set-attributes',
    label: 'Répartir les caractéristiques',
    href: self.href + '/attributes',
    stepIds: ['GENERER_VALEURS', 'ATTRIBUER_VALEURS'],
    requestSchema: {
      type: 'object',
      required: ['version', 'dnd'],
      properties: {
        version: { type: 'integer' },
        dnd: {
          type: 'object',
          properties: {
            scores: {
              type: 'object',
              propertyNames: { enum: nomsCaracteristiques },
              additionalProperties: { type: 'integer' },
            },
            bonuses: {
              type: 'object',
              propertyNames: { enum: ['FORCE', 'CONSTITUTION'] },
              additionalProperties: { type: 'integer' },
            },
            methode: {
              type: 'string',
              enum: ['TABLEAU_STANDARD', 'ACHAT_DE_POINTS', 'TIRAGE_AUX_DES'],
            },
            tirages: { type: 'array', items: { type: 'array', items: { type: 'integer' } } },
          },
        },
      },
    },
  };
  const lancer: Action = {
    ...action,
    id: 'roll-attributes',
    label: 'Tirer les caractéristiques',
    href: self.href + '/dnd/ability-rolls',
    method: 'POST',
    stepIds: ['GENERER_VALEURS'],
    requestSchema: {
      type: 'object',
      required: ['version'],
      properties: { version: { type: 'integer' } },
    },
  };
  const gDes: Guide = {
    ...guide,
    actions: { 'set-attributes': repartition, 'roll-attributes': lancer },
    steps: [
      {
        id: 'GENERER_VALEURS',
        label: 'Générer les valeurs',
        actionIds: ['set-attributes', 'roll-attributes'],
      },
      { id: 'ATTRIBUER_VALEURS', label: 'Attribuer les valeurs', actionIds: ['set-attributes'] },
    ],
  };
  const cDes: Creation = {
    ...creation,
    actions: gDes.actions,
    nextStep: 'GENERER_VALEURS',
    nextActionIds: ['set-attributes', 'roll-attributes'],
    data: { abilities: { methode: 'TABLEAU_STANDARD', bonuses: { FORCE: 2, CONSTITUTION: 1 } } },
  };
  const des = [
    [6, 6, 6, 1],
    [6, 5, 4, 1],
    [6, 4, 4, 2],
    [5, 4, 4, 3],
    [4, 4, 4, 2],
    [3, 3, 2, 1],
  ];

  it('lance les dés dans le carnet sans appel distant puis envoie la répartition à la version inchangée', async () => {
    const sansLancer = { 'set-attributes': repartition };
    const fixture = await ouvrir(
      { ...cDes, actions: sansLancer },
      { ...gDes, actions: sansLancer },
    );
    const c = composant(fixture);
    c.modifierSaisie({
      ...c.saisie(),
      dnd: { bonuses: { FORCE: 2, CONSTITUTION: 1 }, methode: 'TIRAGE_AUX_DES' },
    });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('cliquez sur « Lancer les dés »');
    expect(fixture.nativeElement.querySelector('button[type=submit]').disabled).toBe(true);
    expect(fixture.nativeElement.querySelectorAll('form select').length).toBe(3);
    const bouton = [...fixture.nativeElement.querySelectorAll('button')].find(
      (b: any) => b.textContent.trim() === 'Lancer les dés',
    ) as HTMLButtonElement;
    bouton.click();
    const tirage = http.expectOne(base + '/tirages-caracteristiques');
    expect(tirage.request.method).toBe('POST');
    tirage.flush(des);
    await fixture.whenStable();
    http.expectNone(base + '/gestion-personnage/appeler');
    expect(c.etapeId()).toBe('ATTRIBUER_VALEURS');
    expect(
      fixture.nativeElement.querySelectorAll('[aria-label="Résultats des dés"] li').length,
    ).toBe(6);
    expect(fixture.nativeElement.textContent).toContain('6 + 6 + 6 + 1 → 18');
    expect(fixture.nativeElement.querySelector('button[type=submit]').disabled).toBe(true);
    const selects = [
      ...fixture.nativeElement.querySelectorAll('form select'),
    ] as HTMLSelectElement[];
    expect(selects.length).toBe(9);
    const valeurs = [18, 15, 14, 13, 12, 8];
    for (let i = 0; i < valeurs.length; i++) {
      const select = selects[i + 1];
      select.value = [...select.options].find((o) =>
        o.textContent?.trim().startsWith(`${valeurs[i]} — tirage `),
      )!.value;
      select.dispatchEvent(new Event('change'));
      await fixture.whenStable();
    }
    expect(fixture.nativeElement.querySelector('button[type=submit]').disabled).toBe(false);
    const operation = c.executer();
    const sauvegarde = http.expectOne(base + '/gestion-personnage/appeler');
    expect(sauvegarde.request.body.body).toEqual({
      version: 3,
      dnd: {
        methode: 'TIRAGE_AUX_DES',
        tirages: des,
        scores: Object.fromEntries(nomsCaracteristiques.map((n, i) => [n, valeurs[i]])),
        bonuses: { FORCE: 2, CONSTITUTION: 1 },
      },
    });
    sauvegarde.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' });
    await operation;
    expect(c.tirageLocal()).toEqual(des);
  });

  it('reprend les dés sauvegardés, refuse leur réutilisation et les retire du corps lors du changement de méthode', async () => {
    const fixture = await ouvrir(
      {
        ...cDes,
        nextStep: 'ATTRIBUER_VALEURS',
        data: { donnees: { tiragesCaracteristiques: des } },
      },
      gDes,
    );
    const c = composant(fixture);
    expect(c.tirageAuxDes()).toBe(true);
    c.modifierSaisie({
      ...c.saisie(),
      dnd: {
        methode: 'TIRAGE_AUX_DES',
        scores: Object.fromEntries(nomsCaracteristiques.map((n) => [n, 18])),
        bonuses: { FORCE: 2, CONSTITUTION: 1 },
      },
    });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain(
      'sans réutiliser un résultat supplémentaire',
    );
    expect(c.choixValides()).toBe(false);
    c.modifierSaisie({
      ...c.saisie(),
      dnd: { ...(c.saisie()['dnd'] as object), methode: 'TABLEAU_STANDARD' },
    });
    await fixture.whenStable();
    expect((c.saisie()['dnd'] as Record<string, unknown>)['tirages']).toEqual([]);
    expect(
      fixture.nativeElement.querySelector('[aria-label="Tirage des caractéristiques"]'),
    ).toBeNull();
  });

  it('conserve les choix et affiche le refus si le lancer de dés échoue', async () => {
    const fixture = await ouvrir(cDes, gDes);
    const c = composant(fixture);
    c.modifierSaisie({
      dnd: { methode: 'TIRAGE_AUX_DES', bonuses: { FORCE: 2, CONSTITUTION: 1 } },
    });
    const avant = c.saisie();
    const operation = c.lancerDes();
    http
      .expectOne(base + '/tirages-caracteristiques')
      .flush({}, { status: 503, statusText: 'Unavailable' });
    await operation;
    await fixture.whenStable();
    expect(c.saisie()).toEqual(avant);
    expect(fixture.nativeElement.querySelector('form [role=alert]').textContent).toContain(
      'Le service n’a pas pu lancer les dés',
    );
    expect(c.erreur()).not.toContain('gestionnaire');
    expect(c.busy()).toBe(false);
  });
  it('autorise les valeurs tirées en double et remet uniquement la répartition à zéro après une relance', async () => {
    const doublons = [des[0], des[0], ...des.slice(2)];
    const scores = Object.fromEntries(
      nomsCaracteristiques.map((n, i) => [n, [18, 18, 14, 13, 12, 8][i]]),
    );
    const fixture = await ouvrir(
      {
        ...cDes,
        nextStep: 'ATTRIBUER_VALEURS',
        data: {
          abilities: { methode: 'TIRAGE_AUX_DES', scores, bonuses: { FORCE: 2, CONSTITUTION: 1 } },
          donnees: { tiragesCaracteristiques: doublons },
        },
      },
      gDes,
    );
    const c = composant(fixture);
    expect(c.choixValides()).toBe(true);
    const scoresRelus = [...fixture.nativeElement.querySelectorAll('form select')].slice(
      1,
      7,
    ) as HTMLSelectElement[];
    expect(scoresRelus[0].selectedOptions[0].textContent?.trim()).toBe('18 — tirage 1');
    expect(scoresRelus[1].selectedOptions[0].textContent?.trim()).toBe('18 — tirage 2');
    const operation = c.lancerDes();
    http.expectOne(base + '/tirages-caracteristiques').flush(des);
    await operation;
    await fixture.whenStable();
    expect(c.saisie()).toEqual({
      version: 3,
      dnd: {
        methode: 'TIRAGE_AUX_DES',
        scores: {},
        bonuses: { FORCE: 2, CONSTITUTION: 1 },
        tirages: des,
      },
    });
    expect(c.choixValides()).toBe(false);
  });
  it('distingue deux tirages identiques, retire les tirages affectés et les libère à la désélection', async () => {
    const doublons = [des[0], des[0], ...des.slice(2)];
    const fixture = await ouvrir(
      {
        ...cDes,
        nextStep: 'ATTRIBUER_VALEURS',
        data: {
          donnees: { tiragesCaracteristiques: doublons },
          abilities: {
            methode: 'TIRAGE_AUX_DES',
            scores: {},
            bonuses: { FORCE: 2, CONSTITUTION: 1 },
          },
        },
      },
      gDes,
    );
    const c = composant(fixture);
    const select = (i: number) =>
      fixture.nativeElement.querySelectorAll('form select')[i + 1] as HTMLSelectElement;
    const options = (i: number) => [...select(i).options].map((o) => o.textContent?.trim());
    async function choisir(i: number, texte: string) {
      const champ = select(i);
      champ.value = [...champ.options].find((o) => o.textContent?.trim() === texte)!.value;
      champ.dispatchEvent(new Event('change'));
      await fixture.whenStable();
    }
    expect(options(0)).toEqual([
      'Choisir…',
      '18 — tirage 1',
      '18 — tirage 2',
      '14 — tirage 3',
      '13 — tirage 4',
      '12 — tirage 5',
      '8 — tirage 6',
    ]);
    await choisir(0, '18 — tirage 2');
    expect(options(1)).toContain('18 — tirage 1');
    expect(options(1)).not.toContain('18 — tirage 2');
    await choisir(1, '18 — tirage 1');
    expect(options(2)).not.toContain('18 — tirage 1');
    expect(options(2)).not.toContain('18 — tirage 2');
    expect(select(0).selectedOptions[0].textContent?.trim()).toBe('18 — tirage 2');
    await choisir(0, 'Choisir…');
    expect(options(2)).toContain('18 — tirage 2');
    expect(options(2)).not.toContain('18 — tirage 1');
    expect(select(1).selectedOptions[0].textContent?.trim()).toBe('18 — tirage 1');
    await choisir(2, '18 — tirage 2');
    await choisir(0, '14 — tirage 3');
    await choisir(3, '13 — tirage 4');
    await choisir(4, '12 — tirage 5');
    await choisir(5, '8 — tirage 6');
    expect(c.choixValides()).toBe(true);
    expect(options(0)).toEqual(['Choisir…', '14 — tirage 3']);
    const operation = c.executer();
    const mutation = http.expectOne(base + '/gestion-personnage/appeler');
    expect(mutation.request.body.body.dnd).toEqual({
      methode: 'TIRAGE_AUX_DES',
      scores: {
        FORCE: 14,
        DEXTERITE: 18,
        CONSTITUTION: 18,
        INTELLIGENCE: 13,
        SAGESSE: 12,
        CHARISME: 8,
      },
      bonuses: { FORCE: 2, CONSTITUTION: 1 },
      tirages: doublons,
    });
    mutation.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' });
    await operation;
  });
  it.each([
    { choix: ['+2', '+1', 'Aucun bonus'], attendu: { FORCE: 2, DEXTERITE: 1 } },
    { choix: ['+1', '+1', '+1'], attendu: { FORCE: 1, DEXTERITE: 1, CONSTITUTION: 1 } },
  ])(
    'permet la répartition des bonus $choix sans envoyer de bonus nul',
    async ({ choix, attendu }) => {
      const scores = Object.fromEntries(
        nomsCaracteristiques.map((n, i) => [n, [15, 14, 13, 12, 10, 8][i]]),
      );
      const fixture = await ouvrir(
        {
          ...cDes,
          data: {
            origin: { background: 'SOLDAT' },
            abilities: { scores, bonuses: { FORCE: 1, DEXTERITE: 1, CONSTITUTION: 1 } },
          },
        },
        {
          ...gDes,
          options: { backgroundBonuses: { SOLDAT: ['FORCE', 'DEXTERITE', 'CONSTITUTION'] } },
        },
      );
      const selects = [
        ...fixture.nativeElement.querySelectorAll('form select'),
      ] as HTMLSelectElement[];
      expect(selects.length).toBe(4);
      for (let i = 0; i < choix.length; i++) {
        const select = selects[i + 1];
        expect([...select.options].map((o) => o.textContent?.trim())).toContain('Aucun bonus');
        select.value = [...select.options].find((o) => o.textContent?.trim() === choix[i])!.value;
        select.dispatchEvent(new Event('change'));
        await fixture.whenStable();
      }
      const c = composant(fixture);
      expect(c.choixValides()).toBe(true);
      expect(fixture.nativeElement.querySelector('button[type=submit]').disabled).toBe(false);
      const operation = c.executer();
      const requete = http.expectOne(base + '/gestion-personnage/appeler');
      expect(requete.request.body.body.dnd.bonuses).toEqual(attendu);
      requete.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' });
      await operation;
    },
  );
  it('explique les bonus incomplets et retire les champs vides ou à zéro de la sélection', async () => {
    const fixture = await ouvrir(cDes, gDes);
    const c = composant(fixture);
    c.modifierSaisie({
      dnd: { methode: 'TABLEAU_STANDARD', bonuses: { FORCE: 2, CONSTITUTION: null, DEXTERITE: 0 } },
    });
    await fixture.whenStable();
    expect((c.saisie()['dnd'] as Record<string, unknown>)['bonuses']).toEqual({ FORCE: 2 });
    expect(c.choixValides()).toBe(false);
    expect(fixture.nativeElement.querySelector('#validation-creation').textContent).toContain(
      'choisissez +2 et +1',
    );
    c.modifierSaisie({ dnd: { bonuses: { FORCE: 2, CONSTITUTION: 2 } } });
    expect(c.choixValides()).toBe(false);
    c.modifierSaisie({ dnd: { bonuses: { FORCE: 2, CONSTITUTION: 1, DEXTERITE: undefined } } });
    await fixture.whenStable();
    expect(c.choixValides()).toBe(true);
    expect(fixture.nativeElement.querySelector('#validation-creation')).toBeNull();
  });
  const preparation: Action = {
    id: 'save-preparation',
    label: 'Sauvegarder la préparation',
    href: self.href + '/dnd/preparation',
    method: 'PATCH',
    defaults: { version: 3 },
    stepIds: ['TAILLE', 'PASSE_PRESENT'],
    requestSchema: {
      type: 'object',
      required: ['version', 'preparation'],
      properties: {
        version: { type: 'integer' },
        preparation: {
          type: 'object',
          properties: {
            identite: {
              type: 'object',
              properties: {
                taille: { type: 'string' },
                passe: { type: 'string' },
                present: { type: 'string' },
              },
            },
            dons: { type: 'array', items: { type: 'object' } },
          },
        },
      },
    },
  };
  const gDnd: Guide = {
    ...guide,
    options: {
      finalisation: {
        nomsTailles: { PETITE: 'Petite', MOYENNE: 'Moyenne' },
        languesStandard: ['ELFIQUE', 'NAIN'],
      },
    },
    actions: { 'save-preparation': preparation },
    steps: [
      {
        id: 'ORIGINES',
        label: 'Déterminer les origines',
        actionIds: [],
        substeps: [
          { id: 'TAILLE', label: 'Choisir la taille', actionIds: ['save-preparation'] },
          {
            id: 'PASSE_PRESENT',
            label: 'Imaginer le passé et le présent',
            actionIds: ['save-preparation'],
          },
        ],
      },
    ],
  };
  const cDnd: Creation = {
    ...creation,
    nextStep: 'TAILLE',
    nextActionIds: ['save-preparation'],
    actions: { 'save-preparation': preparation },
    data: {
      donnees: {
        preparation: {
          identite: { taille: 'PETITE', passe: 'Ancien marin' },
          dons: [{ identifiant: 'CHANCEUX' }],
        },
      },
    },
  };

  it('avance entre les étapes D&D partageant le PATCH de préparation et conserve les choix antérieurs', async () => {
    const fixture = await ouvrir(cDnd, gDnd);
    expect(fixture.nativeElement.textContent).not.toContain('Sauvegarder la préparation');
    expect(fixture.nativeElement.querySelector('[aria-current="step"]').textContent).toContain(
      'Taille',
    );
    const champs = fixture.nativeElement.querySelectorAll('form select');
    expect(champs.length).toBe(1);
    expect(champs[0].selectedOptions[0].textContent?.trim()).toBe('Petite');
    champs[0].value = champs[0].options[2].value;
    champs[0].dispatchEvent(new Event('change'));
    await fixture.whenStable();
    const operation = composant(fixture).executer();
    const mutation = http.expectOne(base + '/gestion-personnage/appeler');
    expect(mutation.request.body.body.preparation).toEqual({
      identite: { taille: 'MOYENNE', passe: 'Ancien marin' },
      dons: [
        {
          identifiant: 'CHANCEUX',
          caracteristiqueMagie: null,
          sortNiveau1: null,
          maitrises: [],
          toursDeMagie: [],
        },
      ],
    });
    mutation.flush({});
    await Promise.resolve();
    await Promise.resolve();
    const suivante = {
      ...cDnd,
      version: 4,
      nextStep: 'PASSE_PRESENT',
      data: { donnees: { preparation: mutation.request.body.body.preparation } },
      actions: { 'save-preparation': { ...preparation, defaults: { version: 4 } } },
    };
    http.expectOne(base + '/gestion-personnage/appeler').flush(suivante);
    await Promise.resolve();
    await Promise.resolve();
    http.expectOne(base + '/gestion-personnage/appeler').flush(gDnd);
    await operation;
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[aria-current="step"]').textContent).toContain(
      'Passé et présent',
    );
    expect(fixture.nativeElement.querySelectorAll('form textarea').length).toBe(2);
    expect(composant(fixture).saisie()['version']).toBe(4);
    expect(fixture.nativeElement.textContent).toContain('Enregistrer et continuer');
  });

  it('isole la décision D&D demandée sans envoyer les autres choix déjà enregistrés', async () => {
    const langues: Action = {
      ...preparation,
      id: 'choose-languages',
      label: 'Choisir les langues',
      method: 'PUT',
      stepIds: ['LANGUES'],
      requestSchema: {
        type: 'object',
        required: ['version', 'langues'],
        properties: {
          version: { type: 'integer' },
          langues: {
            type: 'object',
            properties: { langues: { type: 'array', items: { type: 'string' } } },
          },
          preparation: preparation.requestSchema!.properties!['preparation'],
          competencesClasse: { type: 'object' },
        },
      },
    };
    const fixture = await ouvrir(
      {
        ...cDnd,
        nextStep: 'LANGUES',
        nextActionIds: ['choose-languages'],
        actions: { 'choose-languages': langues },
      },
      {
        ...gDnd,
        actions: { 'choose-languages': langues },
        steps: [{ id: 'LANGUES', label: 'Choisir les langues', actionIds: ['choose-languages'] }],
      },
    );
    composant(fixture).saisie.update((s) => ({
      ...s,
      langues: { langues: ['ELFIQUE', 'NAIN'] },
    }));
    const operation = composant(fixture).executer();
    const mutation = http.expectOne(base + '/gestion-personnage/appeler');
    expect(mutation.request.body.body).toEqual({
      version: 3,
      langues: { langues: ['ELFIQUE', 'NAIN'] },
    });
    mutation.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' });
    await operation;
  });

  const langueRoublard: Action = {
    ...preparation,
    stepIds: ['APTITUDES_CLASSE'],
    requestSchema: {
      type: 'object',
      required: ['version', 'preparation'],
      properties: {
        preparation: {
          type: 'object',
          properties: {
            capacites: { type: 'object', properties: { langueRoublard: { type: 'string' } } },
          },
        },
      },
    },
  };
  const languesDepart: Action = {
    ...action,
    id: 'choose-languages',
    label: 'Choisir les langues',
    href: self.href + '/dnd/choices',
    stepIds: ['LANGUES'],
    requestSchema: {
      type: 'object',
      required: ['version', 'langues'],
      properties: {
        langues: {
          type: 'object',
          properties: { langues: { type: 'array', items: { type: 'string' } } },
        },
      },
    },
  };
  const gLangues: Guide = {
    ...guide,
    actions: { 'choose-languages': languesDepart, 'save-preparation': langueRoublard },
    options: {
      finalisation: {
        languesStandard: ['ELFIQUE', 'NAIN', 'ORC', 'COMMUN'],
        languesRoublard: ['ELFIQUE', 'NAIN', 'ORC', 'SYLVESTRE', 'COMMUN', 'ARGOT_DES_VOLEURS'],
        nomsLangues: {
          COMMUN: 'Commun',
          ELFIQUE: 'Elfique',
          NAIN: 'Nain',
          ORC: 'Orc',
          SYLVESTRE: 'Sylvestre',
          ARGOT_DES_VOLEURS: 'Argot des voleurs',
        },
      },
    },
    steps: [
      { id: 'LANGUES', label: 'Langues', actionIds: ['choose-languages'] },
      { id: 'APTITUDES_CLASSE', label: 'Aptitudes', actionIds: ['save-preparation'] },
    ],
  };
  const cLangues: Creation = {
    ...cDnd,
    actions: gLangues.actions,
    nextStep: 'APTITUDES_CLASSE',
    data: {
      donnees: {
        classe: {
          configuration: {
            aptitudesNiveau1: ['ARGOT_DES_VOLEURS'],
            languesFixes: ['ARGOT_DES_VOLEURS'],
          },
        },
        languesChoisies: ['ELFIQUE', 'NAIN'],
        preparation: { capacites: {} },
      },
    },
  };

  it('distingue les quatre langues acquises du roublard et impose une seule langue supplémentaire différente', async () => {
    const fixture = await ouvrir(cLangues, gLangues);
    const c = composant(fixture);
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    expect(form.textContent).toContain(
      'Langues déjà acquises (4) : Commun, Argot des voleurs, Elfique, Nain',
    );
    const select = form.querySelector('select')!;
    expect([...select.options].map((o) => o.textContent?.trim())).toEqual([
      'Choisir…',
      'Orc',
      'Sylvestre',
    ]);
    expect(c.choixValides()).toBe(false);
    select.value = select.options[1].value;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(c.choixValides()).toBe(true);
    const operation = c.executer();
    const mutation = http.expectOne(base + '/gestion-personnage/appeler');
    expect(mutation.request.body.body.preparation.capacites.langueRoublard).toBe('ORC');
    mutation.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' });
    await operation;
  });

  it('permet l’elfique comme langue supplémentaire lorsqu’il ne fait plus partie des deux langues de départ', async () => {
    const fixture = await ouvrir({ ...cLangues, nextStep: 'LANGUES' }, gLangues);
    const c = composant(fixture);
    const cases = fixture.nativeElement.querySelectorAll(
      'form input[type=checkbox]',
    ) as NodeListOf<HTMLInputElement>;
    expect(cases.length).toBe(3);
    expect(cases[2].disabled).toBe(true);
    cases[0].click();
    await fixture.whenStable();
    cases[2].click();
    await fixture.whenStable();
    expect(c.choixValides()).toBe(true);
    const operation = c.executer();
    const mutation = http.expectOne(base + '/gestion-personnage/appeler');
    expect(mutation.request.body.body.langues).toEqual({ langues: ['NAIN', 'ORC'] });
    mutation.flush({});
    await Promise.resolve();
    await Promise.resolve();
    const donnees = (cLangues.data as { donnees: Record<string, unknown> }).donnees;
    http.expectOne(base + '/gestion-personnage/appeler').flush({
      ...cLangues,
      version: 4,
      data: { donnees: { ...donnees, languesChoisies: ['NAIN', 'ORC'] } },
      actions: {
        'choose-languages': { ...languesDepart, defaults: { version: 4 } },
        'save-preparation': { ...langueRoublard, defaults: { version: 4 } },
      },
    });
    await Promise.resolve();
    await Promise.resolve();
    http.expectOne(base + '/gestion-personnage/appeler').flush(gLangues);
    await operation;
    await fixture.whenStable();
    const select = fixture.nativeElement.querySelector('form select') as HTMLSelectElement;
    expect([...select.options].map((o) => o.textContent?.trim())).toEqual([
      'Choisir…',
      'Elfique',
      'Sylvestre',
    ]);
    select.value = select.options[1].value;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(c.choixValides()).toBe(true);
    const enregistrement = c.executer();
    const choix = http.expectOne(base + '/gestion-personnage/appeler');
    expect(choix.request.body.body).toEqual({
      version: 4,
      preparation: { capacites: { langueRoublard: 'ELFIQUE' } },
    });
    choix.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' });
    await enregistrement;
  });

  it('affiche les profils culturels de l’Anneau Unique et transmet le numéro du profil cliqué', async () => {
    const attributs: Action = {
      ...action,
      id: 'set-attributes',
      label: 'Choisir un profil',
      stepIds: ['ATTRIBUTS'],
      requestSchema: {
        type: 'object',
        required: ['version', 'oneRingAttributeSet'],
        properties: {
          version: { type: 'integer' },
          dnd: { type: 'object' },
          oneRingAttributeSet: { type: 'integer' },
        },
      },
    };
    const cAnneau: Creation = {
      ...creation,
      system: 'THE_ONE_RING_2E',
      nextStep: 'ATTRIBUTS',
      actions: { 'set-attributes': attributs },
      nextActionIds: ['set-attributes'],
      data: { origin: { culture: 'HOBBITS' }, attributeSet: 1 },
    };
    const gAnneau: Guide = {
      ...guide,
      system: 'THE_ONE_RING_2E',
      actions: { 'set-attributes': attributs },
      options: {
        culturalAttributes: {
          HOBBITS: [
            { corps: 2, coeur: 7, esprit: 5 },
            { corps: 3, coeur: 6, esprit: 5 },
          ],
          NAINS: [{ corps: 7, coeur: 2, esprit: 5 }],
        },
      },
      steps: [
        { id: 'CULTURE', label: 'Choisir une culture', actionIds: ['choose-culture'] },
        { id: 'ATTRIBUTS', label: 'Déterminer les attributs', actionIds: ['set-attributes'] },
      ],
    };
    const fixture = await ouvrir(cAnneau, gAnneau, 'THE_ONE_RING_2E');
    const profils = fixture.nativeElement.querySelectorAll('form button[aria-pressed]');
    expect(profils.length).toBe(2);
    expect(profils[0].textContent).toContain('Corps 2, Cœur 7, Esprit 5');
    expect(profils[0].getAttribute('aria-pressed')).toBe('true');
    expect(fixture.nativeElement.querySelector('form textarea')).toBeNull();
    profils[1].click();
    await fixture.whenStable();
    expect(profils[1].getAttribute('aria-pressed')).toBe('true');
    expect(fixture.nativeElement.textContent).toContain('Étape 1 sur 2');
    const operation = composant(fixture).executer();
    const mutation = http.expectOne(base + '/gestion-personnage/appeler');
    expect(mutation.request.body.body).toEqual({ version: 3, oneRingAttributeSet: 2 });
    mutation.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' });
    await operation;
    composant(fixture).creation.set({ ...cAnneau, data: { origin: { culture: 'NAINS' } } });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('form button[aria-pressed]').length).toBe(1);
    expect(fixture.nativeElement.querySelector('form button[aria-pressed]').textContent).toContain(
      'Corps 7',
    );
  });

  it('propose la finalisation dans l’étapier quand le service ne signale plus d’étape restante', async () => {
    const finaliser: Action = {
      ...action,
      id: 'finalize',
      label: 'Finaliser le personnage',
      available: true,
    };
    const fixture = await ouvrir(
      { ...creation, nextStep: null, nextActionIds: [], actions: { finalize: finaliser } },
      {
        ...guide,
        system: 'THE_ONE_RING_2E',
        actions: { finalize: finaliser },
        steps: [{ id: 'CULTURE', label: 'Choisir une culture', actionIds: ['choose-culture'] }],
      },
    );
    expect(composant(fixture).actionId()).toBe('finalize');
    expect(fixture.nativeElement.querySelector('[aria-current="step"]').textContent).toContain(
      'Finalisation',
    );
    expect(fixture.nativeElement.textContent).toContain('Étape 2 sur 2');
  });

  it('propose le choix restant dans une étape Anneau Unique regroupant plusieurs opérations', async () => {
    const nommer: Action = { ...action, id: 'set-identity', stepIds: ['NOM_AGE'] };
    const age: Action = {
      ...action,
      id: 'set-age',
      label: 'Renseigner l’âge',
      stepIds: ['NOM_AGE'],
    };
    const vocation: Action = {
      ...action,
      id: 'choose-calling',
      label: 'Choisir une vocation',
      stepIds: ['VOCATION'],
    };
    const aptitudes: Action = {
      ...action,
      id: 'choose-calling-skills',
      label: 'Choisir les aptitudes de vocation',
      stepIds: ['VOCATION'],
    };
    const actions = {
      'set-identity': nommer,
      'set-age': age,
      'choose-calling': vocation,
      'choose-calling-skills': aptitudes,
    };
    const fixture = await ouvrir(
      {
        ...creation,
        system: 'THE_ONE_RING_2E',
        nextStep: 'NOM_AGE',
        nextActionIds: ['set-identity', 'set-age'],
        actions,
        data: { origin: { calling: 'TREASURE_HUNTER' }, donnees: { age: null } },
      },
      {
        ...guide,
        actions,
        steps: [
          {
            id: 'NOM_AGE',
            label: 'Choisir un nom et un âge',
            actionIds: ['set-identity', 'set-age'],
          },
          {
            id: 'VOCATION',
            label: 'Choisir une vocation',
            actionIds: ['choose-calling', 'choose-calling-skills'],
          },
        ],
      },
    );
    expect(composant(fixture).actionId()).toBe('set-age');
    composant(fixture).choisirEtape('VOCATION');
    expect(composant(fixture).actionId()).toBe('choose-calling-skills');
    composant(fixture).choisirAction('choose-calling');
    expect(composant(fixture).actionId()).toBe('choose-calling');
  });

  function guideTalents(action: Action, etape: string): Guide {
    return {
      ...guide,
      system: 'THE_ONE_RING_2E',
      actions: { [action.id]: action },
      options: {
        combatSkills: ['ARCS', 'EPEES', 'HACHES', 'LANCES'],
        nomsCompetences: {
          ARCS: 'Arcs',
          EPEES: 'Épées',
          HACHES: 'Haches',
          LANCES: 'Lances',
          CHANT: 'Chant',
        },
        cultureRules: {
          HOBBITS: {
            favoritesProposees: ['CHANT'],
            combatsPrincipauxProposes: ['ARCS'],
            particularitesProposees: ['Courageux', 'Curieux', 'Fidèle'],
          },
        },
      },
      steps: [
        { id: 'CULTURE', label: 'Choisir une culture', actionIds: [] },
        { id: etape, label: 'Noter les rangs de compétences', actionIds: [action.id] },
        { id: 'SEUILS_REUSSITE', label: 'Calculer les seuils de réussite', actionIds: [] },
      ],
    };
  }
  it('limite le combat secondaire aux armes et efface un choix devenu identique au combat principal', async () => {
    const competences: Action = {
      ...action,
      id: 'choose-skills',
      label: 'Choisir les compétences',
      requestSchema: {
        type: 'object',
        required: ['version', 'favorite', 'primaryCombat', 'secondaryCombat'],
        properties: {
          favorite: { type: 'string', enum: ['CHANT', 'ARCS'] },
          primaryCombat: { type: 'string', enum: ['CHANT', 'ARCS', 'EPEES'] },
          secondaryCombat: { type: 'string', enum: ['CHANT', 'ARCS', 'EPEES', 'HACHES', 'LANCES'] },
        },
      },
    };
    const fixture = await ouvrir(
      {
        ...creation,
        system: 'THE_ONE_RING_2E',
        actions: { 'choose-skills': competences },
        nextStep: 'RANGS_COMPETENCES',
        nextActionIds: ['choose-skills'],
        data: { origin: { culture: 'HOBBITS' } },
      },
      guideTalents(competences, 'RANGS_COMPETENCES'),
    );
    composant(fixture).modifierSaisie({
      favorite: 'CHANT',
      primaryCombat: 'ARCS',
      secondaryCombat: 'EPEES',
    });
    await fixture.whenStable();
    let secondaire = fixture.nativeElement.querySelectorAll('form select')[2] as HTMLSelectElement;
    expect([...secondaire.options].map((o) => o.textContent?.trim())).toEqual([
      'Choisir…',
      'Épées',
      'Haches',
      'Lances',
    ]);
    composant(fixture).modifierSaisie({
      favorite: 'CHANT',
      primaryCombat: 'EPEES',
      secondaryCombat: 'EPEES',
    });
    await fixture.whenStable();
    expect(composant(fixture).saisie()['secondaryCombat']).toBeUndefined();
    secondaire = fixture.nativeElement.querySelectorAll('form select')[2];
    expect([...secondaire.options].map((o) => o.textContent?.trim())).not.toContain('Épées');
    expect(fixture.nativeElement.querySelector('app-etapier-creation').textContent).not.toContain(
      'Noter',
    );
    expect(fixture.nativeElement.querySelector('app-etapier-creation').textContent).not.toContain(
      'Calculer',
    );
  });

  it('explique les particularités et demande exactement deux cases cochées sans ajouter des lignes', async () => {
    const particularites: Action = {
      ...action,
      id: 'choose-features',
      label: 'Choisir les particularités',
      requestSchema: {
        type: 'object',
        required: ['version', 'features'],
        properties: {
          features: { type: 'array', items: { type: 'string' } },
        },
      },
    };
    const fixture = await ouvrir(
      {
        ...creation,
        system: 'THE_ONE_RING_2E',
        actions: { 'choose-features': particularites },
        nextStep: 'PARTICULARITES',
        nextActionIds: ['choose-features'],
        data: { origin: { culture: 'HOBBITS' } },
      },
      guideTalents(particularites, 'PARTICULARITES'),
    );
    const cases = fixture.nativeElement.querySelectorAll('form input[type="checkbox"]');
    expect(cases.length).toBe(3);
    expect(fixture.nativeElement.textContent).toContain(
      'Choisissez exactement deux particularités',
    );
    expect(fixture.nativeElement.querySelector('form textarea')).toBeNull();
    const bouton = fixture.nativeElement.querySelector('form button[type="submit"]');
    expect(bouton.disabled).toBe(true);
    cases[0].click();
    await fixture.whenStable();
    expect(bouton.disabled).toBe(true);
    cases[1].click();
    await fixture.whenStable();
    expect(bouton.disabled).toBe(false);
    expect(cases[2].disabled).toBe(true);
    cases[0].click();
    await fixture.whenStable();
    expect(cases[2].disabled).toBe(false);
    cases[2].click();
    await fixture.whenStable();
    const operation = composant(fixture).executer();
    const mutation = http.expectOne(base + '/gestion-personnage/appeler');
    expect(mutation.request.body.body).toEqual({ version: 3, features: ['Curieux', 'Fidèle'] });
    mutation.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' });
    await operation;
  });

  it('présente uniquement les outils autorisés de l’historique avec le nombre à choisir', async () => {
    const outils: Action = {
      ...preparation,
      stepIds: ['MAITRISES_HISTORIQUE'],
      requestSchema: {
        type: 'object',
        required: ['version', 'preparation'],
        properties: {
          preparation: {
            type: 'object',
            properties: {
              capacites: {
                type: 'object',
                properties: { outilsHistorique: { type: 'array', items: { type: 'string' } } },
              },
            },
          },
        },
      },
    };
    const fixture = await ouvrir(
      {
        ...cDnd,
        nextStep: 'MAITRISES_HISTORIQUE',
        actions: { 'save-preparation': outils },
        data: {
          donnees: {
            historique: { configuration: { choixOutils: { nombre: 1, categories: ['JEUX'] } } },
          },
        },
      },
      {
        ...gDnd,
        actions: { 'save-preparation': outils },
        options: {
          finalisation: {
            outilsParCategorie: { JEUX: ['ECHECS', 'DES'], INSTRUMENTS: ['LUTH'] },
            nomsCategoriesOutils: { JEUX: 'Jeux' },
            nomsOutils: { ECHECS: 'Échecs', DES: 'Dés' },
          },
        },
        steps: [
          {
            id: 'ORIGINES',
            label: 'Déterminer les origines',
            actionIds: [],
            substeps: [
              {
                id: 'MAITRISES_HISTORIQUE',
                label: 'Noter les maîtrises',
                actionIds: ['save-preparation'],
              },
              { id: 'NIVEAU_EXPERIENCE', label: 'Noter le niveau 1', actionIds: [] },
            ],
          },
        ],
      },
    );
    expect(fixture.nativeElement.textContent).toContain('choisir 1 outil(s) ou instrument(s)');
    expect(fixture.nativeElement.querySelectorAll('form input[type="checkbox"]').length).toBe(2);
    expect(fixture.nativeElement.querySelector('form').textContent).toContain('Échecs');
    expect(fixture.nativeElement.querySelector('form').textContent).not.toContain('LUTH');
    expect(fixture.nativeElement.querySelector('app-etapier-creation').textContent).not.toContain(
      'Noter',
    );
  });

  it('garde le don imposé par l’historique et demande uniquement ses trois instruments', async () => {
    const don: Action = {
      ...preparation,
      stepIds: ['DON_HISTORIQUE'],
      requestSchema: {
        type: 'object',
        required: ['version', 'preparation'],
        properties: {
          preparation: {
            type: 'object',
            properties: {
              dons: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    identifiant: { type: 'string' },
                    maitrises: { type: 'array', items: { type: 'string' } },
                    caracteristiqueMagie: { type: 'string' },
                    toursDeMagie: { type: 'array', items: { type: 'string' } },
                    sortNiveau1: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    };
    const fixture = await ouvrir(
      {
        ...cDnd,
        nextStep: 'DON_HISTORIQUE',
        actions: { 'save-preparation': don },
        data: { donnees: { historique: { configuration: { donOrigine: 'MUSICIEN' } } } },
      },
      {
        ...gDnd,
        actions: { 'save-preparation': don },
        options: {
          finalisation: {
            outilsParDon: { MUSICIEN: ['LUTH', 'FLUTE', 'TAMBOUR', 'HARPE'] },
            outilsParCategorie: { INSTRUMENTS_DE_MUSIQUE: ['LUTH', 'FLUTE', 'TAMBOUR', 'HARPE'] },
          },
        },
        steps: [
          {
            id: 'DON_HISTORIQUE',
            label: 'Noter le don de l’historique',
            actionIds: ['save-preparation'],
          },
        ],
      },
    );
    expect(fixture.nativeElement.textContent).toContain('Choisissez trois instruments');
    expect(fixture.nativeElement.querySelector('form textarea')).toBeNull();
    expect(fixture.nativeElement.querySelector('form select')).toBeNull();
    const cases = fixture.nativeElement.querySelectorAll('form input[type="checkbox"]');
    expect(cases.length).toBe(4);
    for (let i = 0; i < 3; i++) {
      cases[i].click();
      await fixture.whenStable();
    }
    expect(cases[3].disabled).toBe(true);
    const operation = composant(fixture).executer();
    const mutation = http.expectOne(base + '/gestion-personnage/appeler');
    expect(mutation.request.body.body.preparation.dons[0]).toEqual({
      identifiant: 'MUSICIEN',
      maitrises: ['FLUTE', 'HARPE', 'LUTH'],
      toursDeMagie: [],
      caracteristiqueMagie: null,
      sortNiveau1: null,
    });
    mutation.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' });
    await operation;
  });

  it('propose les lots d’équipement de l’historique avec leur contenu et envoie uniquement leur code', async () => {
    const equipement: Action = {
      ...action,
      id: 'choose-background-equipment',
      label: 'Équipement',
      requestSchema: {
        type: 'object',
        required: ['version', 'equipementHistorique'],
        properties: {
          equipementHistorique: { type: 'object', properties: { option: { type: 'string' } } },
        },
      },
    };
    const fixture = await ouvrir(
      {
        ...creation,
        actions: { [equipement.id]: equipement },
        nextStep: 'EQUIPEMENT_HISTORIQUE',
        nextActionIds: [equipement.id],
        data: {
          donnees: {
            historique: {
              configuration: {
                equipementsProposes: [
                  { identifiant: 'A', objets: ['Épée', 'Sac'], piecesOr: 8 },
                  { identifiant: 'B', objets: [], piecesOr: 50 },
                ],
              },
            },
            equipementHistorique: { identifiant: 'A', objets: ['Épée', 'Sac'], piecesOr: 8 },
          },
        },
      },
      {
        ...guide,
        actions: { [equipement.id]: equipement },
        steps: [{ id: 'EQUIPEMENT_HISTORIQUE', label: 'Équipement', actionIds: [equipement.id] }],
      },
    );
    const select = fixture.nativeElement.querySelector('form select') as HTMLSelectElement;
    expect([...select.options].map((o) => o.textContent?.trim())).toEqual([
      'Choisir…',
      'Option A : Épée, Sac, 8 pièces d’or',
      'Option B : 50 pièces d’or',
    ]);
    expect(fixture.nativeElement.querySelector('form textarea')).toBeNull();
    select.value = select.options[2].value;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    const operation = composant(fixture).executer();
    const mutation = http.expectOne(base + '/gestion-personnage/appeler');
    expect(mutation.request.body.body).toEqual({
      version: 3,
      equipementHistorique: { option: 'B' },
    });
    mutation.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' });
    await operation;
  });

  it('propose les ennemis jurés du Champion et masque ce choix pour les autres vocations', async () => {
    const vocation: Action = {
      ...action,
      id: 'choose-calling-skills',
      label: 'Aptitudes',
      requestSchema: {
        type: 'object',
        required: ['version', 'vocation'],
        properties: {
          vocation: {
            type: 'object',
            properties: {
              favorites: { type: 'array', items: { type: 'string' } },
              ennemi: { type: 'string' },
            },
          },
        },
      },
    };
    const c: Creation = {
      ...creation,
      system: 'THE_ONE_RING_2E',
      actions: { [vocation.id]: vocation },
      nextStep: 'VOCATION',
      nextActionIds: [vocation.id],
      data: { origin: { calling: 'CHAMPION' } },
    };
    const fixture = await ouvrir(c, {
      ...guide,
      system: c.system,
      actions: { [vocation.id]: vocation },
      options: {
        ennemisChampion: ['Orques', 'Trolls'],
        callingFavouredSkills: {
          CHAMPION: ['CHANT', 'CHASSE'],
          TREASURE_HUNTER: ['CHANT', 'CHASSE'],
        },
      },
      steps: [{ id: 'VOCATION', label: 'Vocation', actionIds: [vocation.id] }],
    });
    expect(
      [...fixture.nativeElement.querySelector('form select').options].map((o: HTMLOptionElement) =>
        o.textContent?.trim(),
      ),
    ).toEqual(['Choisir…', 'Orques', 'Trolls']);
    expect(fixture.nativeElement.querySelector('form textarea')).toBeNull();
    composant(fixture).creation.set({
      ...c,
      data: { origin: { calling: 'TREASURE_HUNTER' } },
    });
    composant(fixture).choisirAction(vocation.id);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('form select')).toBeNull();
    expect(composant(fixture).saisie()['vocation']).toEqual({ favorites: [], ennemi: null });
  });

  it('reprend le nom du carnet à la création sans demander de saisie', async () => {
    const fixture = TestBed.createComponent(FicheExterneCarnet);
    fixture.componentRef.setInput('aventureId', 'a');
    fixture.componentRef.setInput('systeme', 'DND_2024');
    fixture.componentRef.setInput('personnage', { id: 'p', name: 'Arthur' });
    fixture.detectChanges();
    http
      .expectOne(base + '/gestion-personnage/appeler')
      .flush({ links: { systems: { href: '/api/v1/systems', method: 'GET' } } });
    await Promise.resolve();
    await Promise.resolve();
    const creer: Action = { ...action, id: 'create', method: 'POST', defaults: { system: 'DND_2024' } };
    http
      .expectOne(base + '/gestion-personnage/appeler')
      .flush([{ ...guide, actions: { create: creer }, links: {} }]);
    await fixture.whenStable();
    await vi.waitFor(() => expect(composant(fixture).busy()).toBe(false));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nom du personnage');
    expect(fixture.nativeElement.querySelector('input')).toBeNull();
    const operation = composant(fixture).creer();
    const mutation = http.expectOne(base + '/gestion-personnage/appeler');
    expect(mutation.request.body.body).toEqual({ system: 'DND_2024', name: 'Arthur' });
    mutation.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' });
    await operation;
  });

  it('rattache le nouveau brouillon avant de charger le guide et réessaie sans recréer', async () => {
    const fixture = TestBed.createComponent(FicheExterneCarnet);
    fixture.componentRef.setInput('aventureId', 'a');
    fixture.componentRef.setInput('systeme', 'DND_2024');
    fixture.componentRef.setInput('personnage', { id: 'p', name: 'Arthur' });
    fixture.detectChanges();
    http.expectOne(base + '/gestion-personnage/appeler').flush({
      links: { systems: { href: '/api/v1/rule-systems', method: 'GET' } },
    });
    await Promise.resolve();
    await Promise.resolve();
    http.expectOne(base + '/gestion-personnage/appeler').flush([
      { ...guide, actions: { create: { ...action, id: 'create', method: 'POST', defaults: { system: 'DND_2024' } } } },
    ]);
    await fixture.whenStable();
    const fiche = composant(fixture);
    await vi.waitFor(() => expect(fiche.busy()).toBe(false));
    const premiere = fiche.creer();
    const creationReq = http.expectOne(base + '/gestion-personnage/appeler');
    expect(creationReq.request.body.method).toBe('POST');
    creationReq.flush(creation);
    const rattachement = http.expectOne(base + '/fiche');
    expect(rattachement.request.method).toBe('PUT');
    expect(rattachement.request.body).toEqual({ creationId: 'c' });
    http.expectNone(base + '/gestion-personnage/appeler');
    rattachement.flush({ detail: 'Rattachement indisponible' }, { status: 503, statusText: 'Unavailable' });
    await premiere;
    expect(fiche.erreur()).toBe('Rattachement indisponible');

    const reprise = fiche.creer();
    http.expectNone(base + '/gestion-personnage/appeler');
    http.expectOne(base + '/fiche').flush({ id: 'c' });
    await Promise.resolve();
    await Promise.resolve();
    const read = http.expectOne(base + '/gestion-personnage/appeler');
    expect(read.request.body.href).toBe(guideLien.href);
    read.flush(guide);
    await reprise;
    expect(fiche.creation()?.id).toBe('c');
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
    fiche.fermer();
    expect(saved).toHaveBeenCalledOnce();
  });

  it('rattache une fiche existante avant de la consulter et rafraîchit le carnet à la fermeture', async () => {
    const fixture = TestBed.createComponent(FicheExterneCarnet);
    fixture.componentRef.setInput('aventureId', 'a');
    fixture.componentRef.setInput('systeme', 'DND_2024');
    fixture.componentRef.setInput('personnage', { id: 'p', name: 'Arthur' });
    fixture.detectChanges();
    http.expectOne(base + '/gestion-personnage/appeler').flush({
      links: { systems: { href: '/api/v1/rule-systems', method: 'GET' } },
    });
    await Promise.resolve();
    await Promise.resolve();
    http.expectOne(base + '/gestion-personnage/appeler').flush([guide]);
    await fixture.whenStable();
    const fiche = composant(fixture);
    await vi.waitFor(() => expect(fiche.busy()).toBe(false));
    const operation = fiche.ouvrirExistante('c');
    http.expectNone(base + '/gestion-personnage/appeler');
    const liaison = http.expectOne(base + '/fiche');
    expect(liaison.request.body).toEqual({ creationId: 'c' });
    liaison.flush({ id: 'c' });
    const read = http.expectOne(base + '/gestion-personnage/appeler');
    expect(read.request.body.href).toBe(self.href);
    read.flush(creation);
    await Promise.resolve();
    await Promise.resolve();
    http.expectOne(base + '/gestion-personnage/appeler').flush(guide);
    await operation;
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
    fiche.fermer();
    expect(saved).toHaveBeenCalledOnce();
  });

  it('renseigne automatiquement le nom d’un ancien brouillon vide avant d’afficher les étapes', async () => {
    const nommer: Action = { ...action, id: 'set-identity' };
    const fixture = TestBed.createComponent(FicheExterneCarnet);
    fixture.componentRef.setInput('aventureId', 'a');
    fixture.componentRef.setInput('systeme', 'DND_2024');
    fixture.componentRef.setInput('personnage', { id: 'p', name: 'Arthur', referenceFiche: { id: 'c' } });
    fixture.detectChanges();
    http
      .expectOne(base + '/gestion-personnage/appeler')
      .flush({ ...creation, name: '', actions: { 'set-identity': nommer } });
    await Promise.resolve();
    await Promise.resolve();
    const mutation = http.expectOne(base + '/gestion-personnage/appeler');
    expect(mutation.request.body.body).toEqual({ version: 3, name: 'Arthur' });
    mutation.flush({});
    await Promise.resolve();
    await Promise.resolve();
    http.expectOne(base + '/gestion-personnage/appeler').flush(creation);
    await Promise.resolve();
    await Promise.resolve();
    http.expectOne(base + '/gestion-personnage/appeler').flush(guide);
    await vi.waitFor(() => expect(composant(fixture).busy()).toBe(false));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('form textarea')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Nommer le personnage');
  });

  it('ne demande des sorts que pour le don d’initiation sélectionné et garde le don d’historique fixe', async () => {
    const don: Action = {
      ...preparation,
      requestSchema: {
        type: 'object',
        required: ['version', 'preparation'],
        properties: {
          preparation: {
            type: 'object',
            properties: {
              capacites: {
                type: 'object',
                properties: { competencesEspece: { type: 'array', items: { type: 'string' } } },
              },
              dons: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    identifiant: { type: 'string' },
                    caracteristiqueMagie: { type: 'string' },
                    toursDeMagie: { type: 'array', items: { type: 'string' } },
                    sortNiveau1: { type: 'string' },
                    maitrises: { type: 'array', items: { type: 'string' } },
                  },
                },
              },
            },
          },
        },
      },
    };
    const fixture = await ouvrir(
      {
        ...cDnd,
        nextStep: 'CHOIX_ESPECE',
        actions: { 'save-preparation': don },
        data: {
          donnees: {
            historique: {
              configuration: { donOrigine: 'ATTAQUANT_SAUVAGE', competencesMaitrisees: [] },
            },
            espece: {
              configuration: {
                donOrigineAuChoix: true,
                nombreCompetencesAuChoix: 1,
                competencesProposees: ['PERCEPTION'],
              },
            },
            preparation: {
              capacites: { competencesEspece: ['PERCEPTION'] },
              dons: [{ identifiant: 'ATTAQUANT_SAUVAGE' }, { identifiant: 'CHANCEUX' }],
            },
          },
        },
      },
      {
        ...gDnd,
        actions: { 'save-preparation': don },
        options: {
          finalisation: {
            donsOrigine: ['ATTAQUANT_SAUVAGE', 'CHANCEUX', 'INITIE_A_LA_MAGIE_CLERC'],
            sorts: [
              { identifiant: 'LUMIERE', niveau: 0, classes: ['CLERIC'] },
              { identifiant: 'SOINS', niveau: 1, classes: ['CLERIC'] },
            ],
          },
        },
        steps: [
          { id: 'CHOIX_ESPECE', label: 'Talents de l’espèce', actionIds: ['save-preparation'] },
        ],
      },
    );
    expect(fixture.nativeElement.querySelectorAll('form select').length).toBe(1);
    expect(fixture.nativeElement.querySelector('form').textContent).not.toContain(
      'Caractéristique de magie',
    );
    expect(composant(fixture).choixValides()).toBe(true);
    const select = fixture.nativeElement.querySelector('form select') as HTMLSelectElement;
    expect([...select.options].map((o) => o.textContent?.trim())).not.toContain(
      'Attaquant sauvage',
    );
    select.value = select.options[2].value;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('form').textContent).toContain(
      'Caractéristique de magie',
    );
    expect(composant(fixture).choixValides()).toBe(false);
    const donActuel = fixture.nativeElement.querySelector('form select') as HTMLSelectElement;
    donActuel.value = donActuel.options[1].value;
    donActuel.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('form').textContent).not.toContain(
      'Caractéristique de magie',
    );
    expect(composant(fixture).choixValides()).toBe(true);
    expect((composant(fixture).saisie()['preparation'] as any).dons[0].identifiant).toBe(
      'ATTAQUANT_SAUVAGE',
    );
  });

  it('valide les aptitudes du guerrier sans redemander les outils historiques ou la langue du roublard', async () => {
    const capacites = {
      type: 'object',
      properties: {
        styleCombat: { type: 'string' },
        bottesArmes: { type: 'array', items: { type: 'string' } },
        outilsHistorique: { type: 'array', items: { type: 'string' } },
        competencesEspece: { type: 'array', items: { type: 'string' } },
        langueRoublard: { type: 'string' },
      },
    };
    const a: Action = {
      ...preparation,
      requestSchema: {
        type: 'object',
        required: ['version', 'preparation'],
        properties: { preparation: { type: 'object', properties: { capacites } } },
      },
    };
    const fixture = await ouvrir(
      {
        ...cDnd,
        actions: { 'save-preparation': a },
        nextStep: 'APTITUDES_CLASSE',
        data: {
          donnees: {
            classe: {
              configuration: {
                maitrisesArmes: ['ARMES_DE_GUERRE'],
                profilCapacites: { stylesCombat: ['DEFENSE'], nombreBottes: 1 },
                aptitudesNiveau1: [],
                choixOutils: { nombre: 0, categories: [] },
              },
            },
            preparation: {
              capacites: {
                outilsHistorique: ['JEU_DE_DES'],
                competencesEspece: ['PERCEPTION'],
                styleCombat: 'DEFENSE',
                bottesArmes: ['EPEE_LONGUE'],
              },
            },
          },
        },
      },
      {
        ...gDnd,
        actions: { 'save-preparation': a },
        options: {
          finalisation: {
            armes: [
              { identifiant: 'EPEE_LONGUE', nom: 'Épée longue', categorie: 'ARMES_DE_GUERRE' },
            ],
            languesRoublard: ['ELFIQUE'],
          },
        },
        steps: [{ id: 'APTITUDES_CLASSE', label: 'Aptitudes', actionIds: ['save-preparation'] }],
      },
    );
    const texte = fixture.nativeElement.querySelector('form').textContent;
    expect(texte).not.toContain('Outils d’historique');
    expect(texte).not.toContain('Langue du roublard');
    expect(composant(fixture).choixValides()).toBe(true);
    const operation = composant(fixture).executer();
    const mutation = http.expectOne(base + '/gestion-personnage/appeler');
    expect(mutation.request.body.body.preparation.capacites.outilsHistorique).toEqual([
      'JEU_DE_DES',
    ]);
    mutation.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' });
    await operation;
  });

  it('limite les bottes du roublard aux armes maîtrisées et ses expertises aux compétences acquises', async () => {
    const aptitudes: Action = {
      ...preparation,
      requestSchema: {
        type: 'object',
        required: ['version', 'preparation'],
        properties: {
          preparation: {
            type: 'object',
            properties: {
              capacites: {
                type: 'object',
                properties: {
                  expertises: { type: 'array', items: { type: 'string' } },
                  bottesArmes: { type: 'array', items: { type: 'string' } },
                },
              },
            },
          },
        },
      },
    };
    const fixture = await ouvrir(
      {
        ...cDnd,
        actions: { 'save-preparation': aptitudes },
        nextStep: 'APTITUDES_CLASSE',
        data: {
          donnees: {
            classe: {
              configuration: {
                maitrisesArmes: ['ARMES_COURANTES', 'ARMES_DE_GUERRE_FINESSE_OU_LEGERES'],
                profilCapacites: { nombreBottes: 2, nombreExpertises: 2 },
              },
            },
            historique: { configuration: { competencesMaitrisees: ['DISCRETION'] } },
            competencesClasse: ['PERCEPTION'],
            preparation: {
              capacites: { competencesEspece: ['ACROBATIES'], expertises: [], bottesArmes: [] },
              dons: [{ identifiant: 'DOUE', maitrises: ['INTUITION', 'OUTILS_DE_VOLEUR'] }],
            },
          },
        },
      },
      {
        ...gDnd,
        actions: { 'save-preparation': aptitudes },
        options: {
          finalisation: {
            outils: ['OUTILS_DE_VOLEUR'],
            outilsParDon: { DOUE: ['INTUITION', 'RELIGION', 'OUTILS_DE_VOLEUR'] },
            armes: [
              { identifiant: 'DAGUE', nom: 'Dague', categorie: 'ARMES_COURANTES' },
              {
                identifiant: 'RAPIERE',
                nom: 'Rapière',
                categorie: 'ARMES_DE_GUERRE',
                finesse: true,
              },
              {
                identifiant: 'CIMETERRE',
                nom: 'Cimeterre',
                categorie: 'ARMES_DE_GUERRE',
                legere: true,
              },
              {
                identifiant: 'HACHE_A_DEUX_MAINS',
                nom: 'Hache à deux mains',
                categorie: 'ARMES_DE_GUERRE',
              },
            ],
          },
        },
        steps: [{ id: 'APTITUDES_CLASSE', label: 'Aptitudes', actionIds: ['save-preparation'] }],
      },
    );
    const fieldset = (titre: string) =>
      ([...fixture.nativeElement.querySelectorAll('fieldset')] as HTMLFieldSetElement[]).find(
        (f) => f.querySelector(':scope > legend')?.textContent === titre,
      )!;
    const armes = fieldset('Bottes d’armes');
    expect(armes.textContent).toContain('Rapière');
    expect(armes.textContent).toContain('Cimeterre');
    expect(armes.textContent).not.toContain('Hache à deux mains');
    const casesArmes = armes.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
    expect(casesArmes.length).toBe(3);
    casesArmes[0].click();
    await fixture.whenStable();
    casesArmes[1].click();
    await fixture.whenStable();
    expect(casesArmes[2].disabled).toBe(true);
    const expertises = fieldset('Expertises');
    expect(expertises.textContent?.toLowerCase()).toContain('acrobaties');
    expect(expertises.textContent?.toLowerCase()).toContain('intuition');
    expect(expertises.textContent?.toLowerCase()).not.toContain('religion');
    expect(expertises.textContent?.toLowerCase()).not.toContain('outils');
    const casesExpertises = expertises.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
    expect(casesExpertises.length).toBe(4);
    casesExpertises[0].click();
    await fixture.whenStable();
    casesExpertises[1].click();
    await fixture.whenStable();
    expect(casesExpertises[2].disabled).toBe(true);
    expect(composant(fixture).choixValides()).toBe(true);
  });

  it('retrouve les maîtrises enregistrées à la finalisation et permet de remplacer un ancien doublon', async () => {
    const competences: Action = {
      ...action,
      id: 'choose-skills',
      requestSchema: {
        type: 'object',
        required: ['version', 'competencesClasse'],
        properties: {
          competencesClasse: {
            type: 'object',
            properties: { competences: { type: 'array', items: { type: 'string' } } },
          },
        },
      },
    };
    const fixture = await ouvrir(
      {
        ...cDnd,
        actions: { 'choose-skills': competences },
        nextStep: 'COMPETENCES_CLASSE',
        data: {
          donnees: {
            classe: {
              configuration: {
                nombreCompetences: 2,
                competencesProposees: [
                  'PERCEPTION',
                  'ATHLETISME',
                  'ESCAMOTAGE',
                  'DISCRETION',
                  'ACROBATIES',
                  'INTUITION',
                ],
              },
            },
            historique: { configuration: { competencesMaitrisees: ['DISCRETION'] } },
            competencesClasse: ['ACROBATIES'],
            preparation: {
              capacites: { competencesEspece: ['ACROBATIES'] },
              dons: [{ identifiant: 'DOUE', maitrises: ['INTUITION'] }],
            },
          },
        },
      },
      {
        ...gDnd,
        actions: { 'choose-skills': competences },
        steps: [{ id: 'COMPETENCES_CLASSE', label: 'Compétences', actionIds: ['choose-skills'] }],
      },
    );
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    expect(form.textContent?.toLowerCase()).not.toContain('discretion');
    expect(form.textContent?.toLowerCase()).not.toContain('intuition');
    expect(form.textContent).toContain('Décochez-les pour les remplacer');
    expect(composant(fixture).choixValides()).toBe(false);
    const ancienChoix = form.querySelector<HTMLInputElement>('input[type=checkbox]:checked')!;
    ancienChoix.click();
    await fixture.whenStable();
    const cases = form.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
    expect(cases.length).toBe(3);
    expect(form.textContent?.toLowerCase()).not.toContain('acrobaties');
    cases[0].click();
    await fixture.whenStable();
    cases[1].click();
    await fixture.whenStable();
    expect(cases[2].disabled).toBe(true);
    expect(composant(fixture).choixValides()).toBe(true);
    const operation = composant(fixture).executer();
    const mutation = http.expectOne(base + '/gestion-personnage/appeler');
    expect(mutation.request.body.body.competencesClasse.competences).toEqual([
      'PERCEPTION',
      'ATHLETISME',
    ]);
    mutation.flush({ detail: 'Conflit' }, { status: 409, statusText: 'Conflict' });
    await operation;
  });

  it('affiche et cible le refus 422 près du bouton sans perdre les choix ni recharger la fiche', async () => {
    const fixture = await ouvrir();
    const component = composant(fixture);
    component.modifierSaisie({ characterClass: 'WIZARD', version: 3 });
    const operation = component.executer();
    http
      .expectOne(base + '/gestion-personnage/appeler')
      .flush(JSON.stringify({ detail: 'Cette classe ne permet pas cette sélection.' }), {
        status: 422,
        statusText: 'Unprocessable Entity',
      });
    await operation;
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    const retour = fixture.nativeElement.querySelector('form [role="alert"]') as HTMLElement;
    expect(retour.textContent).toContain('Cette classe ne permet pas cette sélection.');
    expect(retour.hidden).toBe(false);
    expect(document.activeElement).toBe(retour);
    expect(component.saisie()['characterClass']).toBe('WIZARD');
    expect(retour.textContent).not.toContain('Recharger la fiche');
    expect(fixture.nativeElement.querySelector('form button[type="submit"]').disabled).toBe(false);
  });

  it('explique immédiatement le choix manquant à côté du bouton désactivé puis retire le message après correction', async () => {
    const a: Action = {
      ...action,
      requestSchema: {
        type: 'object',
        required: ['version', 'characterClass'],
        properties: { characterClass: { type: 'string', enum: ['FIGHTER', 'WIZARD'] } },
      },
    };
    const fixture = await ouvrir(
      { ...creation, actions: { [a.id]: a } },
      { ...guide, actions: { [a.id]: a } },
    );
    const formulaire = fixture.nativeElement.querySelector('form');
    expect(formulaire.querySelector('button[type="submit"]').disabled).toBe(true);
    expect(formulaire.textContent).toContain('Classe : sélectionnez une proposition.');
    const select = formulaire.querySelector('select') as HTMLSelectElement;
    expect(select.getAttribute('aria-invalid')).toBe('true');
    select.value = select.options[1].value;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(formulaire.querySelector('#validation-creation')).toBeNull();
    expect(formulaire.querySelector('button[type="submit"]').disabled).toBe(false);
  });
});
