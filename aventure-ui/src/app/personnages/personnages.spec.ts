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

  it('creates a character without a sheet and deletes only an existing sheet', async () => {
    const fixture = await ouvrir();
    const component = fixture.componentInstance;
    component.nom.setValue('Arthur');
    component.ajouter();
    const creation = http.expectOne(`${base}/aventure-1/personnage`);
    expect(creation.request.body).toEqual({ name: 'Arthur', description: '', historique: '', inventaire: [], estJoueur: false });
    creation.flush(null);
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
    const personnage = { id: 'personnage-1', name: 'Arthur', estJoueur: true, description: '', historique: '', inventaire: [], fiche: { systemeJeu: 'DND_5E_2024' as const, niveau: 1, caracteristiques: {}, competences: {} } };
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
      fiche: { systemeJeu: 'DND_5E_2024' as const, niveau: 1, caracteristiques: {}, competences: {} } };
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
    await upload(new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' }));
    http.expectNone(`${base}/aventure-1/personnage/pnj/image`);
    expect(component.error()).toContain('2 Mo');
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
      fiche: { systemeJeu: 'DND_5E_2024' as const, niveau: 1, caracteristiques: {}, competences: {} } };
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

});
