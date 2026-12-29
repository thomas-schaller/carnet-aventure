import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DiceFace, DiceRoller } from '@thomas-schaller/dice-ui';
import type { VueJournal } from '../common/journal.model';
import { ContexteDes } from './contexte-des';
import { Lanceur } from './lanceur';

describe('Panneau de dés', () => {
  const moteur = '/des/api/v1/rolls';
  const journal = 'http://localhost:8081/aventure/a/journal/des';
  const resultat = { groups: [{ faces: 6 as const, values: [5], modifier: 0, total: 5 }], total: 5 };

  function ouvrir() {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const contexte = TestBed.inject(ContexteDes);
    const page = {
      id: 'a',
      journal: signal<VueJournal | null>({ numeroScene: 3, entrees: [], resume: '', chaos: 5 }),
      archive: signal<number | null>(null),
      chargement: signal(false),
      testEffectue: signal(true),
    };
    const fixture = TestBed.createComponent(Lanceur);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    host.querySelector('button')!.click();
    fixture.detectChanges();
    const dice = fixture.debugElement.query(By.directive(DiceRoller)).componentInstance as DiceRoller;
    return { http, contexte, page, fixture, host, dice };
  }

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('lance les dés préconfigurés manuellement et ne crée pas un événement de dés libre', async () => {
    const { http, contexte, page, fixture, host } = ouvrir();
    contexte.ouvrir(page);
    const enregistrer = vi.fn();
    contexte.preparerAction({id: 'action', aventure: 'a', numeroScene: 3, libelle: 'Bilbo — Athlétisme',
      request: {groups: [{faces: 12, quantity: 2, modifier: 0}, {faces: 6, quantity: 2, modifier: 0}]},
      enCours: signal(false), enregistrer});
    fixture.detectChanges();
    expect(host.textContent).toContain('Bilbo');
    http.expectNone(moteur);
    const operation = fixture.componentInstance.lancer.lancerAction();
    contexte.annulerAction('action');
    expect(contexte.action()?.id).toBe('action');
    const appel = http.expectOne(moteur);
    expect(appel.request.body.groups).toEqual([{faces: 12, quantity: 2, modifier: 0}, {faces: 6, quantity: 2, modifier: 0}]);
    const tirage = {groups: [{faces: 12, values: [11, 12], modifier: 0, total: 23},
      {faces: 6, values: [2, 6], modifier: 0, total: 8}], total: 31};
    appel.flush(tirage);
    await operation;
    expect(enregistrer).toHaveBeenCalledOnce();
    expect(enregistrer).toHaveBeenCalledWith(tirage);
    await fixture.componentInstance.lancer.lancerAction();
    http.expectNone(moteur); http.expectNone(journal);
    contexte.annulerAction('action');
    expect(contexte.action()?.resultat).toEqual(tirage);
    fixture.detectChanges();
    const section = () => host.querySelector('[aria-label="Résultat du test de personnage"]')!;
    const valeurs = () => fixture.debugElement.queryAll(By.directive(DiceFace))
      .filter(de => section().contains(de.nativeElement))
      .map(de => {
        const face = de.componentInstance as DiceFace;
        return [face.type(), face.value()];
      });
    expect(valeurs()).toEqual([[12, 11], [12, 12], [6, 2], [6, 6]]);
    expect(section().querySelectorAll('dice-face svg')).toHaveLength(4);
    contexte.terminerAction('action');
    fixture.detectChanges();
    expect(host.textContent).toContain('d12 : 11, 12');
    expect(valeurs()).toEqual([[12, 11], [12, 12], [6, 2], [6, 6]]);
  });

  it('affiche le d20 du PJ après la sauvegarde et à la réouverture, sans relancer', async () => {
    const { http, contexte, page, fixture, host, dice } = ouvrir();
    contexte.ouvrir(page);
    const enregistrer = vi.fn(() => contexte.terminerAction('pj'));
    contexte.preparerAction({ id: 'pj', aventure: 'a', numeroScene: 3, libelle: 'PJ',
      request: { groups: [{ faces: 20, quantity: 1, modifier: 0 }] },
      enCours: signal(false), enregistrer });
    fixture.detectChanges();
    const lancer = Array.from(host.querySelectorAll('button'))
      .find(button => button.textContent?.trim() === 'Lancer les dés')!;
    lancer.click();
    http.expectOne(moteur).flush({groups: [{faces: 20, values: [17], modifier: 0, total: 17}], total: 17});
    await vi.waitFor(() => expect(enregistrer).toHaveBeenCalledOnce());
    fixture.detectChanges();
    const face = () => host.querySelector('[aria-label="Résultat du test de personnage"] dice-face');
    expect(face()?.querySelector('svg')?.textContent).toContain('17');
    host.querySelector<HTMLButtonElement>('aside button')!.click();
    fixture.detectChanges();
    host.querySelector<HTMLButtonElement>('.languette')!.click();
    fixture.detectChanges();
    expect(face()?.querySelector('svg')?.textContent).toContain('17');
    http.expectNone(moteur);
    http.expectNone(journal);
    const libre = dice.start();
    await Promise.resolve();
    http.expectOne(moteur).flush(resultat);
    await libre;
    http.expectOne(journal).flush(page.journal());
    fixture.detectChanges();
    expect(face()).toBeNull();
    expect(enregistrer).toHaveBeenCalledOnce();
  });

  it('annule une préparation avant le tirage sans enregistrer', () => {
    const { http, contexte, page } = ouvrir();
    contexte.ouvrir(page);
    const enregistrer = vi.fn();
    contexte.preparerAction({ id: 'action', aventure: 'a', numeroScene: 3, libelle: 'PJ',
      request: { groups: [{ faces: 6, quantity: 1, modifier: 0 }] },
      enCours: signal(false), enregistrer });
    contexte.annulerAction('action');
    expect(contexte.action()).toBeNull();
    expect(enregistrer).not.toHaveBeenCalled();
    http.expectNone(moteur);
    http.expectNone(journal);
  });

  it('lance automatiquement une action PNJ une seule fois', async () => {
    const { http, contexte, page, fixture } = ouvrir();
    contexte.ouvrir(page);
    const enregistrer = vi.fn();
    contexte.preparerAction({ id: 'pnj', aventure: 'a', numeroScene: 3, libelle: 'PNJ',
      request: { groups: [{ faces: 6, quantity: 1, modifier: 0 }] },
      enCours: signal(false), enregistrer, automatique: true });
    fixture.detectChanges();
    await Promise.resolve();
    http.expectOne(moteur).flush(resultat);
    await vi.waitFor(() => expect(enregistrer).toHaveBeenCalledOnce());
    fixture.detectChanges();
    http.expectNone(moteur); http.expectNone(journal);
  });

  it('bascule avec la languette et lui rend le focus après Échap', () => {
    const { host, fixture } = ouvrir();
    const languette = host.querySelector<HTMLButtonElement>('.languette')!;
    const panneau = host.querySelector('aside')!;
    expect(languette.getAttribute('aria-expanded')).toBe('true');
    languette.click();
    fixture.detectChanges();
    expect(languette.getAttribute('aria-expanded')).toBe('false');
    expect(panneau.hasAttribute('inert')).toBe(true);
    languette.click();
    fixture.detectChanges();
    expect(panneau.hasAttribute('inert')).toBe(false);
    panneau.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(document.activeElement).toBe(languette);
    expect(languette.getAttribute('aria-expanded')).toBe('false');
  });

  it('conserve la cible au départ, le détail et un seul événement', async () => {
    const { http, contexte, page, fixture, dice, host } = ouvrir();
    const quitter = contexte.ouvrir(page);
    fixture.detectChanges();
    expect(host.textContent).toContain('Enregistrement · Scène 3');
    const operation = dice.start();
    await Promise.resolve();
    const appel = http.expectOne(moteur);
    quitter();
    appel.flush(resultat);
    await operation;
    const ecriture = http.expectOne(journal);
    expect(ecriture.request.body).toEqual({
      id: expect.any(String),
      numeroScene: 3,
      faces: 6,
      valeurs: [5],
      modificateur: 0,
      total: 5,
    });
    contexte.ouvrir(page);
    ecriture.flush({ ...page.journal(), resume: 'jet' });
    expect(page.journal()?.resume).toBe('jet');
    dice.rolled.emit(resultat);
    http.expectNone(journal);
  });

  for (const mode of ['scenes', 'archive', 'absente', 'non initialisée']) {
    it('ne persiste pas un lancer libre depuis ' + mode, async () => {
      const { http, contexte, page, fixture, dice, host } = ouvrir();
      if (mode !== 'scenes') contexte.ouvrir(page);
      if (mode === 'archive') page.archive.set(1);
      if (mode === 'absente') page.journal.set(null);
      if (mode === 'non initialisée') page.testEffectue.set(false);
      fixture.detectChanges();
      expect(host.textContent).toContain('Lancer libre');
      const operation = dice.start();
      await Promise.resolve();
      const appel = http.expectOne(moteur);
      contexte.ouvrir({ ...page, archive: signal(null), testEffectue: signal(true) });
      appel.flush(resultat);
      await operation;
      http.expectNone(journal);
    });
  }

  it('signale un échec de sauvegarde sans effacer le résultat à la réouverture', async () => {
    const { http, contexte, page, fixture, dice, host } = ouvrir();
    contexte.ouvrir(page);
    const operation = dice.start();
    await Promise.resolve();
    http.expectOne(moteur).flush(resultat);
    await operation;
    http.expectOne(journal).flush(null, { status: 503, statusText: 'Indisponible' });
    host.querySelector<HTMLButtonElement>('aside button')!.click();
    fixture.detectChanges();
    expect(host.querySelector('aside')!.hasAttribute('inert')).toBe(true);
    host.querySelector('button')!.click();
    fixture.detectChanges();
    expect(host.querySelector('[role=alert]')?.textContent).toContain('impossible');
    expect(host.querySelector('[data-testid=roll-total]')?.textContent).toBe('5');
  });

  it('ne journalise jamais une panne du moteur', async () => {
    const { http, contexte, page, dice } = ouvrir();
    contexte.ouvrir(page);
    const operation = dice.start();
    await Promise.resolve();
    http.expectOne(moteur).error(new ProgressEvent('error'));
    await operation;
    http.expectNone(journal);
  });
});

