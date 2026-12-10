import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Communautes } from './communautes';
import { AventureStore } from '../aventures/aventure.store';
import { Aventure } from '../common/aventure.model';

const base = 'http://localhost:8081/aventure/aventure-1/communaute';
describe('Communautes', () => {
  const store = { loadAll: vi.fn() };
  let http: HttpTestingController;
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({ imports: [Communautes], providers: [
      provideHttpClient(), provideHttpClientTesting(), { provide: AventureStore, useValue: store },
    ] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  async function ouvrir(communautes: Aventure['communautes'] = []) {
    const fixture = TestBed.createComponent(Communautes);
    fixture.componentRef.setInput('aventure', { id: 'aventure-1', titre: 'Voyage', notes: '', communautes });
    await fixture.whenStable();
    return fixture;
  }

  it('opens the creation form on demand and closes it on cancel or successful save', async () => {
    const fixture = await ouvrir();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    const ajouter = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find(button => button.textContent?.trim() === 'Ajouter une communauté')!;
    ajouter.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('form')).toBeTruthy();
    fixture.componentInstance.form.controls.nom.setValue('Brouillon');
    const annuler = Array.from(fixture.nativeElement.querySelectorAll('form button') as NodeListOf<HTMLButtonElement>)
      .find(button => button.textContent?.trim() === 'Annuler')!;
    annuler.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    fixture.componentInstance.ouvrirCreation();
    expect(fixture.componentInstance.form.controls.nom.value).toBe('');
    fixture.componentInstance.form.controls.nom.setValue('Camelot');
    fixture.componentInstance.ajouter();
    http.expectOne(base).flush(null);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    fixture.componentInstance.modifier({ id: 'camelot', nom: 'Camelot', taille: 'VILLE' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('form')).toBeTruthy();
    expect(fixture.componentInstance.form.controls.nom.value).toBe('Camelot');
  });

  it('validates input, creates a community and refreshes the list without duplicate requests', async () => {
    const fixture = await ouvrir();
    const component = fixture.componentInstance;
    component.form.controls.nom.setValue('   ');
    component.ajouter();
    http.expectNone(base);
    component.form.patchValue({ nom: '  Camelot  ', taille: 'VILLE', description: 'Une cité fortifiée' });
    component.ajouter(); component.ajouter();
    const request = http.expectOne(base);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toMatchObject({ nom: 'Camelot', taille: 'VILLE', description: 'Une cité fortifiée' });
    request.flush(null);
    expect(store.loadAll).toHaveBeenCalledOnce();
    expect(component.form.controls.nom.value).toBe('');
    fixture.componentRef.setInput('aventure', { id: 'aventure-1', titre: 'Voyage', notes: '',
      communautes: [{ id: 'camelot', ...request.request.body, ponderation: 1 }] });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Camelot');
    expect(fixture.nativeElement.textContent).toContain('Ville');
    expect(fixture.nativeElement.querySelector('app-ponderation').textContent).toContain('1/3');
  });

  it('adjusts community weight and preserves the previous value on failure', async () => {
    const fixture = await ouvrir([{ id: 'camelot', nom: 'Camelot', taille: 'VILLE', ponderation: 3 }]);
    const moins = fixture.nativeElement.querySelector('app-ponderation button[aria-label^="Réduire"]') as HTMLButtonElement;
    const plus = fixture.nativeElement.querySelector('app-ponderation button[aria-label^="Augmenter"]') as HTMLButtonElement;
    expect(plus.disabled).toBe(true);
    moins.click();
    const request = http.expectOne(`${base}/camelot/ponderation`);
    expect(request.request.body).toEqual({ ponderation: 2 });
    request.flush(null, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-ponderation').textContent).toContain('3/3');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeTruthy();
    expect(store.loadAll).not.toHaveBeenCalled();
    moins.click();
    http.expectOne(`${base}/camelot/ponderation`).flush(null);
    expect(store.loadAll).toHaveBeenCalledOnce();
  });

  it('keeps entered community information after a creation error', async () => {
    const fixture = await ouvrir();
    const component = fixture.componentInstance;
    component.form.patchValue({ nom: 'Bree', taille: 'BOURGADE', description: 'Une auberge' });
    component.ajouter();
    http.expectOne(base).flush(null, { status: 500, statusText: 'Error' });
    expect(component.form.getRawValue()).toMatchObject({ nom: 'Bree', taille: 'BOURGADE', description: 'Une auberge' });
    expect(component.saving()).toBe(false);
    expect(component.error()).toBeTruthy();
    expect(store.loadAll).not.toHaveBeenCalled();
  });
  it('displays the whole image at large size and uploads originals without cropping', async () => {
    const communaute = { id: 'camelot', nom: 'Camelot', taille: 'VILLE' as const, image: 'data:image/png;base64,ancien',
      imageCadrage: { zoom: 2, x: 20, y: 80 } };
    const fixture = await ouvrir([communaute]);
    const image = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(image.alt).toBe('Image de Camelot');
    expect(image.style.transform).toBe('');
    expect(image.style.objectPosition).toBe('');
    expect(image.classList.contains('w-full')).toBe(true);
    expect(image.classList.contains('h-auto')).toBe(true);
    expect(fixture.nativeElement.textContent).not.toContain('Recadrer l’image');
    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [new File(['portrait'], 'camelot.png', { type: 'image/png' })] });
    await fixture.componentInstance.modifierImage(communaute, { target: input } as unknown as Event);
    const request = http.expectOne(`${base}/camelot/image`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ image: 'data:image/png;base64,cG9ydHJhaXQ=' });
    request.flush(null);
    expect(store.loadAll).toHaveBeenCalledOnce();
    fixture.componentInstance.supprimerImage(communaute);
    const suppression = http.expectOne(`${base}/camelot/image`);
    expect(suppression.request.body).toEqual({ image: null });
    suppression.flush(null);
  });

  it('retains the original image when a replacement fails', async () => {
    const communaute = { id: 'camelot', nom: 'Camelot', taille: 'VILLE' as const, image: 'data:image/png;base64,ancien' };
    const fixture = await ouvrir([communaute]);
    const file = new File(['nouvelle image'], 'camelot.png', { type: 'image/png' });
    await fixture.componentInstance.modifierImage(communaute,
      { target: { files: [file], value: '' } } as unknown as Event);
    http.expectOne(`${base}/camelot/image`).flush(null, { status: 500, statusText: 'Error' });
    expect(communaute.image).toBe('data:image/png;base64,ancien');
    expect(fixture.componentInstance.error()).toBeTruthy();
    expect(store.loadAll).not.toHaveBeenCalled();
  });

  it('rejects unsupported and oversized community images without uploading them', async () => {
    const communaute = { id: 'camelot', nom: 'Camelot', taille: 'VILLE' as const };
    const fixture = await ouvrir([communaute]);
    const uploader = (file: File) => fixture.componentInstance.modifierImage(communaute,
      { target: { files: [file], value: '' } } as unknown as Event);
    await uploader(new File(['svg'], 'image.svg', { type: 'image/svg+xml' }));
    await uploader(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'image.png', { type: 'image/png' }));
    http.expectNone(`${base}/camelot/image`);
    expect(fixture.componentInstance.error()).toContain('5 Mo');
  });

  it('creates all details, selects existing characters and edits or clears them without losing failed input', async () => {
    const fixture = await ouvrir();
    const component = fixture.componentInstance;
    const arthur = { id: 'arthur', name: 'Arthur', description: 'Roi' };
    const merlin = { id: 'merlin', name: 'Merlin', estJoueur: true };
    fixture.componentRef.setInput('aventure', { id: 'aventure-1', titre: 'Voyage', personnages: [arthur, merlin], communautes: [] });
    await fixture.whenStable();
    expect(component.personnagesDisponibles()).toEqual([arthur, merlin]);
    component.form.patchValue({ nom: 'Camelot', taille: 'VILLE', traitsDistinctifs: ' Remparts \n\nTours',
      estCelebrePour: 'La Table ronde', calamiteActuelle: 'Famine', lieuxInteret: 'Château\nMarché',
      dirigeantId: 'arthur', individusNotablesIds: ['merlin'], valeurObjetLePlusCher: 1234.5 });
    component.ajouter();
    const creation = http.expectOne(base);
    expect(creation.request.body).toEqual({ nom: 'Camelot', taille: 'VILLE', description: '',
      traitsDistinctifs: ['Remparts', 'Tours'], estCelebrePour: 'La Table ronde', calamiteActuelle: 'Famine',
      lieuxInteret: ['Château', 'Marché'], dirigeantId: 'arthur', individusNotablesIds: ['merlin'], valeurObjetLePlusCher: 1234.5 });
    creation.flush(null);
    const communaute = { ...creation.request.body, id: 'camelot', dirigeant: arthur, individusNotables: [merlin] };
    fixture.componentRef.setInput('aventure', { id: 'aventure-1', titre: 'Voyage', personnages: [arthur, merlin], communautes: [communaute] });
    await fixture.whenStable();
    for (const texte of ['Remparts', 'Tours', 'Famine', 'La Table ronde', 'Château', 'Marché', 'Arthur', 'Merlin', 'PO']) {
      expect(fixture.nativeElement.querySelector('details').textContent).toContain(texte);
    }
    component.modifier(communaute);
    expect(component.form.controls.traitsDistinctifs.value).toBe('Remparts\nTours');
    expect(component.form.controls.dirigeantId.value).toBe('arthur');
    expect(component.form.controls.individusNotablesIds.value).toEqual(['merlin']);
    component.form.controls.valeurObjetLePlusCher.setValue(-1);
    component.ajouter(); http.expectNone(`${base}/camelot`);
    component.form.controls.valeurObjetLePlusCher.setValue(1.123);
    component.ajouter(); http.expectNone(`${base}/camelot`);
    component.form.patchValue({ traitsDistinctifs: '', lieuxInteret: '', dirigeantId: null, individusNotablesIds: [], valeurObjetLePlusCher: 0 });
    component.ajouter();
    const failed = http.expectOne(`${base}/camelot`);
    expect(failed.request.method).toBe('PUT');
    expect(failed.request.body).toMatchObject({ traitsDistinctifs: [], lieuxInteret: [], dirigeantId: null, individusNotablesIds: [], valeurObjetLePlusCher: 0 });
    failed.flush(null, { status: 500, statusText: 'Error' });
    expect(component.edition()).toBe(communaute);
    expect(component.form.controls.valeurObjetLePlusCher.value).toBe(0);
    component.ajouter(); http.expectOne(`${base}/camelot`).flush(null);
    expect(component.edition()).toBeNull();
    expect(component.form.controls.nom.value).toBe('');
    component.modifier(communaute); component.annulerEdition();
    expect(component.edition()).toBeNull();
    expect(component.form.controls.individusNotablesIds.value).toEqual([]);
  });

});
