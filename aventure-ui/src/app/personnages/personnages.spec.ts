import { MatDialog } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { CadrageImage } from '../common/personnage.model';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Personnages } from './personnages';
import { AventureStore } from '../aventures/aventure.store';

const base = 'http://localhost:8081/aventure';
const definition = { id: 'DND_5E_2024', libelle: 'D&D 2024', caracteristiques: ['FORCE'], competences: ['ATHLETISME'] };

describe('Personnages', () => {
  let http: HttpTestingController;
  let dialogClosed: Subject<CadrageImage | undefined>;
  const dialog = { open: vi.fn() };
  const cadrage = { zoom: 2, x: 25, y: 75 };
  const selectedAventure = signal<any>({ id: 'aventure-1', personnages: [] });
  const store = { selectedAventure, loadAll: vi.fn() };
  beforeEach(() => {
    vi.clearAllMocks();
    dialogClosed = new Subject();
    dialog.open.mockReturnValue({ afterClosed: () => dialogClosed });
    selectedAventure.set({ id: 'aventure-1', personnages: [] });
    TestBed.configureTestingModule({ imports: [Personnages], providers: [
      provideHttpClient(), provideHttpClientTesting(), { provide: MatDialog, useValue: dialog }, { provide: AventureStore, useValue: store },
    ] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  async function ouvrir() {
    const fixture = TestBed.createComponent(Personnages);
    http.expectOne(`${base}/systemes-jeu`).flush([definition]);
    await fixture.whenStable();
    return fixture;
  }

  it('opens the shared creation directly without creating an intermediate NPC', async () => {
    selectedAventure.set({ id: 'aventure-1', systemeJeu: 'DND_5E_2024', personnages: [] });
    const fixture = await ouvrir();
    const component = fixture.componentInstance;
    component.ajouterJoueur();
    http.expectNone(`${base}/aventure-1/personnage`);
    expect(component.editing()?.name).toBe('');
    expect(component.editing()?.id).toBeUndefined();
    expect(component.creationJoueur()).toBe(true);
    expect(component.ongletActif()).toBe(0);
  });

  it('creates a character without a sheet and deletes only an existing sheet', async () => {
    const fixture = await ouvrir();
    const component = fixture.componentInstance;
    component.ongletActif.set(0);
    component.nom.setValue('Arthur');
    component.ajouter();
    const creation = http.expectOne(`${base}/aventure-1/personnage`);
    expect(creation.request.body).toEqual({ name: 'Arthur', description: '', historique: '', inventaire: [], estJoueur: false });
    creation.flush(null);
    expect(component.ongletActif()).toBe(1);
    component.supprimer({ id: 'personnage-1', name: 'Arthur', description: '', historique: '', inventaire: [] });
    const suppression = http.expectOne(`${base}/aventure-1/personnage/personnage-1/fiche`);
    expect(suppression.request.method).toBe('DELETE');
    suppression.flush(null);
    expect(store.loadAll).toHaveBeenCalledTimes(2);
  });
  it('creates a non-player until a sheet exists and updates existing players without replacing their sheet', async () => {
    const fixture = await ouvrir();
    const component = fixture.componentInstance;
    component.nom.setValue('Arthur');
    component.ajouter();
    const creation = http.expectOne(`${base}/aventure-1/personnage`);
    expect(creation.request.body.estJoueur).toBe(false);
    creation.flush(null);
    const personnage = { id: 'personnage-1', name: 'Arthur', estJoueur: true, description: '', historique: '', inventaire: [], referenceFiche: { id: 'fiche-1', systemeJeu: 'DND_5E_2024' as const, urlService: 'http://fiches' }, fiche: { systemeJeu: 'DND_5E_2024' as const, niveau: 1, caracteristiques: {}, competences: {} } };
    component.modifierType(personnage);
    const changement = http.expectOne(`${base}/aventure-1/personnage/personnage-1/type`);
    expect(changement.request.method).toBe('PUT');
    expect(changement.request.body).toEqual({ estJoueur: false });
    changement.flush('Erreur', { status: 500, statusText: 'Error' });
    expect(personnage.estJoueur).toBe(true);
    expect(component.error()).toBeTruthy();
    component.modifierType(personnage);
    http.expectOne(`${base}/aventure-1/personnage/personnage-1/type`).flush(null);
    expect(store.loadAll).toHaveBeenCalledTimes(2);
  });

  it('disables player selection without a sheet and blocks deleting the sheet of a player', async () => {
    const sansFiche = { id: 'pnj', name: 'Sans fiche', estJoueur: false, description: '', historique: '', inventaire: [] };
    const joueur = { ...sansFiche, id: 'pj', name: 'Joueur', estJoueur: true,
      referenceFiche: { id: 'fiche-1', systemeJeu: 'DND_5E_2024' as const, urlService: 'http://fiches' }, fiche: { systemeJeu: 'DND_5E_2024' as const, niveau: 1, creationValidee: true, caracteristiques: {}, competences: {} } };
    selectedAventure.set({ id: 'aventure-1', systemeJeu: 'DND_5E_2024', personnages: [sansFiche, joueur] });
    const fixture = await ouvrir();
    const cards = Array.from(fixture.nativeElement.querySelectorAll('article')) as HTMLElement[];
    const pnj = cards.find(card => card.textContent?.includes('Sans fiche'))!;
    expect(pnj.querySelector<HTMLInputElement>('input[type="checkbox"]')!.disabled).toBe(true);
    fixture.componentInstance.modifierType(sansFiche);
    http.expectNone(`${base}/aventure-1/personnage/pnj/type`);
    expect(fixture.componentInstance.error()).toContain('Ajoutez une fiche');
    fixture.componentInstance.supprimer(joueur);
    http.expectNone(`${base}/aventure-1/personnage/pj/fiche`);
    expect(fixture.componentInstance.error()).toContain('Décochez');
    fixture.componentInstance.ongletActif.set(0);
    await fixture.whenStable();
    const carteJoueur = fixture.nativeElement.querySelector('.character-card--player') as HTMLElement;
    expect(carteJoueur.textContent).toContain('Ouvrir la fiche');
    const titre = carteJoueur.querySelector('.character-title-row')!;
    expect(titre.querySelector('h4')?.textContent).toContain('Joueur');
    expect(titre.querySelector('button')?.textContent).toContain('Ouvrir la fiche');
    expect(carteJoueur.querySelector('.character-header > .character-portrait')).not.toBeNull();
    const enTete = fixture.nativeElement.querySelector('.character-section-heading') as HTMLElement;
    expect(enTete.querySelector('h3')?.textContent).toContain('Personnages joueurs');
    expect(enTete.querySelector('button')?.textContent).toContain('Créer un personnage joueur');

    expect(carteJoueur.textContent).not.toContain('Consulter la fiche');
    expect(carteJoueur.textContent).not.toContain('Inventaire');
  });

  it('uploads and replaces a portrait, displays it and can remove it', async () => {
    const personnage = { id: 'pnj', name: 'Arthur', description: '', historique: '', inventaire: [], image: 'data:image/png;base64,old' };
    selectedAventure.set({ id: 'aventure-1', personnages: [personnage] });
    const fixture = await ouvrir();
    const portrait = fixture.nativeElement.querySelector('article img') as HTMLImageElement;
    expect(portrait.getAttribute('src')).toBe(personnage.image);
    expect(portrait.alt).toBe('Portrait de Arthur');
    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['portrait'], 'portrait.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    await fixture.componentInstance.modifierImage(personnage, { target: input } as unknown as Event);
    http.expectNone(`${base}/aventure-1/personnage/pnj/image`);
    dialogClosed.next(cadrage);
    const request = http.expectOne(`${base}/aventure-1/personnage/pnj/image`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body.image).toBe('data:image/png;base64,cG9ydHJhaXQ=');
    expect(request.request.body.imageCadrage).toEqual(cadrage);
    request.flush(null);
    expect(store.loadAll).toHaveBeenCalledOnce();
    fixture.componentInstance.supprimerImage(personnage);
    const suppression = http.expectOne(`${base}/aventure-1/personnage/pnj/image`);
    expect(suppression.request.body).toEqual({ image: null });
    suppression.flush(null);
  });

  it('rejects unsupported or oversized portraits and preserves the previous image on server errors', async () => {
    const personnage = { id: 'pnj', name: 'Arthur', description: '', historique: '', inventaire: [], image: 'data:image/png;base64,old' };
    const fixture = await ouvrir();
    const component = fixture.componentInstance;
    const upload = (file: File) => component.modifierImage(personnage, { target: { files: [file], value: '' } } as unknown as Event);
    await upload(new File(['svg'], 'portrait.svg', { type: 'image/svg+xml' }));
    await upload(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' }));
    http.expectNone(`${base}/aventure-1/personnage/pnj/image`);
    expect(component.error()).toContain('5 Mo');
    await upload(new File(['portrait'], 'portrait.png', { type: 'image/png' }));
    dialogClosed.next(cadrage);
    http.expectOne(`${base}/aventure-1/personnage/pnj/image`).flush(null, { status: 500, statusText: 'Error' });
    expect(personnage.image).toBe('data:image/png;base64,old');
    expect(component.saving()).toBe(false);
    expect(component.error()).toBeTruthy();
    expect(store.loadAll).not.toHaveBeenCalled();
  });

  it('can reframe an existing image and leaves it unchanged on cancellation', async () => {
    const personnage = { id: 'pnj', name: 'Arthur', description: '', historique: '', inventaire: [],
      image: 'data:image/png;base64,old', imageCadrage: cadrage };
    selectedAventure.set({ id: 'aventure-1', personnages: [personnage] });
    const fixture = await ouvrir();
    const portrait = fixture.nativeElement.querySelector('article img') as HTMLImageElement;
    expect(portrait.style.objectPosition).toBe('25% 75%');
    expect(portrait.style.transformOrigin).toBe('25% 75%');
    expect(portrait.style.transform).toBe('scale(2)');
    fixture.componentInstance.recadrerImage(personnage);
    expect(dialog.open.mock.calls[0][1].data).toEqual({ image: personnage.image, nom: 'Arthur', cadrage });
    dialogClosed.next(undefined);
    http.expectNone(`${base}/aventure-1/personnage/pnj/image`);
    expect(personnage.imageCadrage).toEqual(cadrage);
    expect(store.loadAll).not.toHaveBeenCalled();
    dialogClosed.next({ zoom: 1.5, x: 50, y: 10 });
    const request = http.expectOne(`${base}/aventure-1/personnage/pnj/image`);
    expect(request.request.body).toEqual({ image: personnage.image, imageCadrage: { zoom: 1.5, x: 50, y: 10 } });
    request.flush(null);
  });

  it('changes character weight without changing its type, image or sheet', async () => {
    const personnage = { id: 'pnj', name: 'Arthur', description: '', historique: '', inventaire: [], ponderation: 2 };
    selectedAventure.set({ id: 'aventure-1', personnages: [personnage] });
    const fixture = await ouvrir();
    const minus = fixture.nativeElement.querySelector('app-ponderation button[aria-label^="Réduire"]') as HTMLButtonElement;
    minus.click();
    const request = http.expectOne(`${base}/aventure-1/personnage/pnj/ponderation`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ ponderation: 1 });
    request.flush(null);
    expect(store.loadAll).toHaveBeenCalledOnce();
    selectedAventure.set({ id: 'aventure-1', personnages: [{ ...personnage, ponderation: 1 }] });
    await fixture.whenStable();
    expect(minus.disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('app-ponderation').textContent).toContain('1/3');
  });

  it('only displays weighting for NPCs and updates the controls when player status changes', async () => {
    const joueur = { id: 'pj', name: 'Joueur', description: '', historique: '', inventaire: [], estJoueur: true, ponderation: 3,
      referenceFiche: { id: 'fiche-1', systemeJeu: 'DND_5E_2024' as const, urlService: 'http://fiches' }, fiche: { systemeJeu: 'DND_5E_2024' as const, niveau: 1, caracteristiques: {}, competences: {} } };
    const pnj = { id: 'pnj', name: 'PNJ', description: '', historique: '', inventaire: [], estJoueur: false, ponderation: 2 };
    selectedAventure.set({ id: 'aventure-1', personnages: [joueur, pnj] });
    const fixture = await ouvrir();
    expect(fixture.nativeElement.querySelectorAll('app-ponderation').length).toBe(1);
    expect(fixture.nativeElement.querySelector('app-ponderation [role="group"]').getAttribute('aria-label')).toBe('Pondération de PNJ');
    fixture.componentInstance.modifierPonderation(joueur, 2);
    http.expectNone(`${base}/aventure-1/personnage/pj/ponderation`);
    selectedAventure.set({ id: 'aventure-1', personnages: [{ ...joueur, estJoueur: false }, pnj] });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('app-ponderation').length).toBe(2);
    selectedAventure.set({ id: 'aventure-1', personnages: [joueur, pnj] });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('app-ponderation').length).toBe(1);
  });

  it('separates players and NPCs into tabs and refreshes counts when a character changes status', async () => {
    const joueur = { id: 'pj', name: 'Arthur joueur', description: 'Un roi', historique: '', inventaire: [], estJoueur: true,
      referenceFiche: { id: 'fiche-1', systemeJeu: 'DND_5E_2024' as const, urlService: 'http://fiches' }, fiche: { systemeJeu: 'DND_5E_2024' as const, niveau: 1, caracteristiques: {}, competences: {} } };
    const pnj = { id: 'pnj', name: 'Merlin PNJ', description: 'Un mage', historique: '', inventaire: [], estJoueur: false };
    selectedAventure.set({ id: 'aventure-1', systemeJeu: 'DND_5E_2024', personnages: [joueur, pnj] });
    const fixture = await ouvrir();
    const tabs = () => Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]')) as HTMLElement[];
    const cards = () => Array.from(fixture.nativeElement.querySelectorAll('article')) as HTMLElement[];
    expect(tabs().map(tab => tab.textContent?.trim())).toEqual(['Joueurs (1)', 'Non-joueurs (1)', 'Communautés (0)']);
    expect(tabs()[1].getAttribute('aria-selected')).toBe('true');
    expect(cards().length).toBe(1);
    expect(cards()[0].textContent).toContain('Merlin PNJ');
    tabs()[0].click();
    await fixture.whenStable();
    expect(tabs()[0].getAttribute('aria-selected')).toBe('true');
    expect(cards().length).toBe(1);
    expect(cards()[0].textContent).toContain('Arthur joueur');
    expect(cards()[0].querySelector('app-ponderation')).toBeNull();
    expect(cards()[0].textContent).toContain('Ouvrir la fiche');
    fixture.componentInstance.modifierType(joueur);
    const request = http.expectOne(`${base}/aventure-1/personnage/pj/type`);
    expect(request.request.body).toEqual({ estJoueur: false });
    request.flush(null);
    selectedAventure.set({ id: 'aventure-1', systemeJeu: 'DND_5E_2024', personnages: [{ ...joueur, estJoueur: false }, pnj] });
    await fixture.whenStable();
    expect(tabs().map(tab => tab.textContent?.trim())).toEqual(['Joueurs (0)', 'Non-joueurs (2)', 'Communautés (0)']);
    expect(cards().length).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('Aucun personnage joueur.');
    tabs()[1].click();
    await fixture.whenStable();
    expect(cards().length).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('app-ponderation').length).toBe(2);
  });

  it('switches NPCs between cards and a compact list while keeping portraits, weighting and details accessible', async () => {
    const arthur = { id: 'pnj-1', name: 'Arthur PNJ', description: 'Un roi en voyage', historique: '', inventaire: [],
      estJoueur: false, ponderation: 2, image: 'data:image/png;base64,portrait', imageCadrage: { zoom: 2, x: 25, y: 75 },
      referenceFiche: { id: 'fiche-1', systemeJeu: 'DND_5E_2024' as const, urlService: 'http://fiches' }, fiche: { systemeJeu: 'DND_5E_2024' as const, niveau: 1, caracteristiques: {}, competences: {} } };
    const merlin = { id: 'pnj-2', name: 'Merlin PNJ', description: 'Un mage', historique: '', inventaire: [], estJoueur: false };
    const joueur = { ...arthur, id: 'pj', name: 'Joueur', estJoueur: true };
    selectedAventure.set({ id: 'aventure-1', systemeJeu: 'DND_5E_2024', personnages: [arthur, merlin, joueur] });
    const fixture = await ouvrir();
    const choixVue = () => fixture.nativeElement.querySelector('[aria-label="Affichage des personnages non-joueurs"]') as HTMLElement;
    const boutonsVue = () => choixVue().querySelectorAll('button');
    expect(fixture.nativeElement.querySelectorAll('article').length).toBe(2);
    expect(boutonsVue()[1].getAttribute('aria-pressed')).toBe('true');
    boutonsVue()[0].click();
    await fixture.whenStable();
    expect(boutonsVue()[0].getAttribute('aria-pressed')).toBe('true');
    const lignes = fixture.nativeElement.querySelectorAll('ul[aria-label="Liste des personnages non-joueurs"] > li') as NodeListOf<HTMLElement>;
    expect(lignes.length).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('article').length).toBe(0);
    expect(lignes[0].textContent).toContain('Arthur PNJ');
    expect(lignes[0].textContent).toContain('Un roi en voyage');
    expect(Array.from(lignes[0].querySelectorAll('button')).some(b => b.textContent?.trim() === 'Ouvrir la fiche')).toBe(true);

    expect(lignes[0].querySelector('img')!.style.transform).toBe('scale(2)');
    expect(lignes[0].querySelector('img')!.style.objectPosition).toBe('25% 75%');
    const augmenter = lignes[0].querySelector<HTMLButtonElement>('app-ponderation button[aria-label^="Augmenter"]')!;
    augmenter.click();
    const poids = http.expectOne(`${base}/aventure-1/personnage/pnj-1/ponderation`);
    expect(poids.request.body).toEqual({ ponderation: 3 });
    poids.flush(null);
    await fixture.whenStable();
    const details = lignes[0].querySelector<HTMLButtonElement>('button[aria-label^="Afficher les détails"]')!;
    details.click();
    await fixture.whenStable();
    expect(details.getAttribute('aria-expanded')).toBe('true');
    expect(lignes[0].querySelector('article')!.textContent).toContain('Ouvrir la fiche');
    expect(lignes[0].querySelector('article .character-title-row button')?.textContent).toContain('Ouvrir la fiche');
    expect(Array.from(lignes[0].querySelectorAll('button')).filter(b => b.textContent?.trim() === 'Ouvrir la fiche')).toHaveLength(1);

    expect(lignes[0].querySelector('article')!.textContent).toContain('Modifier l’image');
    expect(lignes[0].querySelector('article input[type="checkbox"]')).not.toBeNull();
    expect(lignes[0].querySelectorAll('app-ponderation').length).toBe(1);
    boutonsVue()[1].click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('ul[aria-label="Liste des personnages non-joueurs"]')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('article').length).toBe(2);
    boutonsVue()[0].click();
    await fixture.whenStable();
    const tabs = fixture.nativeElement.querySelectorAll('[role="tab"]') as NodeListOf<HTMLElement>;
    tabs[0].click();
    await fixture.whenStable();
    expect(choixVue()).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('article').length).toBe(1);
    expect(fixture.nativeElement.querySelector('form[aria-label="Créer un personnage"]')).toBeNull();
    tabs[1].click();
    await fixture.whenStable();
    expect(boutonsVue()[0].getAttribute('aria-pressed')).toBe('true');
    expect(fixture.nativeElement.querySelector('form[aria-label="Créer un personnage"]')).not.toBeNull();
  });

  it('offers community creation and weighting in a separate tab and updates its counter', async () => {
    const communaute = { id: 'camelot', nom: 'Camelot', taille: 'VILLE', description: 'Une cité fortifiée', ponderation: 2 };
    selectedAventure.set({ id: 'aventure-1', personnages: [], communautes: [communaute] });
    const fixture = await ouvrir();
    const tabs = () => fixture.nativeElement.querySelectorAll('[role="tab"]') as NodeListOf<HTMLElement>;
    expect(tabs()[2].textContent).toContain('Communautés (1)');
    tabs()[2].click();
    await fixture.whenStable();
    const communautes = fixture.nativeElement.querySelector('app-communautes') as HTMLElement;
    expect(communautes.textContent).toContain('Camelot');
    expect(communautes.querySelector('app-ponderation')!.textContent).toContain('2/3');
    expect(communautes.querySelector('form')).toBeNull();
    Array.from(communautes.querySelectorAll('button')).find(button => button.textContent?.trim() === 'Ajouter une communauté')!.click();
    await fixture.whenStable();
    const nom = communautes.querySelector<HTMLInputElement>('input[formControlName="nom"]')!;
    nom.value = 'Bree';
    nom.dispatchEvent(new Event('input', { bubbles: true }));
    communautes.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    const creation = http.expectOne(`${base}/aventure-1/communaute`);
    expect(creation.request.body).toMatchObject({ nom: 'Bree', taille: 'VILLAGE', description: '' });
    creation.flush(null);
    selectedAventure.set({ id: 'aventure-1', personnages: [], communautes: [communaute,
      { id: 'bree', nom: 'Bree', taille: 'VILLAGE', ponderation: 1 }] });
    await fixture.whenStable();
    expect(tabs()[2].textContent).toContain('Communautés (2)');
    expect(communautes.textContent).toContain('Bree');
  });

});
