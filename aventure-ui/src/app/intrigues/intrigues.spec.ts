import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { Intrigues } from './intrigues';
import { IntrigueFormDialog } from './intrigue-form-dialog';
import { AventureStore } from '../aventures/aventure.store';

describe('Intrigues page', () => {
  const selectedAventure = signal<any>(undefined);
  const loading = signal(false);
  const store = { selectedAventure, loading, select: vi.fn(), loadAll: vi.fn() };
  const dialog = { open: vi.fn() };
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  beforeEach(() => {
    vi.clearAllMocks();
    selectedAventure.set({ id: 'aventure-1', objectifs: [] });
    loading.set(false);
    params = new BehaviorSubject(convertToParamMap({ id: 'aventure-1' }));
    TestBed.configureTestingModule({ imports: [Intrigues], providers: [
      provideHttpClient(), provideHttpClientTesting(),
      { provide: ActivatedRoute, useValue: { paramMap: params } },
      { provide: AventureStore, useValue: store }, { provide: MatDialog, useValue: dialog },
    ] });
  });

  it('shows the empty list and opens creation for the selected adventure', async () => {
    const fixture = TestBed.createComponent(Intrigues);
    await fixture.whenStable();
    expect(store.select).toHaveBeenCalledWith('aventure-1');
    expect(fixture.nativeElement.textContent).toContain('Aucune intrigue');
    fixture.nativeElement.querySelector('button').click();
    expect(dialog.open).toHaveBeenCalledWith(IntrigueFormDialog, expect.objectContaining({ data: { aventureId: 'aventure-1', intrigue: undefined } }));
  });

  it('displays statuses and edits the correct intrigue with a duplicate description', async () => {
    const objectifs = [
      { id: 'i1', description: 'Trouver le Graal', statut: 'ACTIVE' },
      { id: 'i2', description: 'Trouver le Graal', statut: 'RESOLVED' },
      { id: 'i3', description: 'Protéger Camelot', statut: 'FAILED' },
    ];
    selectedAventure.set({ id: 'aventure-1', objectifs });
    const fixture = TestBed.createComponent(Intrigues);
    await fixture.whenStable();
    const lignes = fixture.nativeElement.querySelectorAll('ul li') as NodeListOf<HTMLElement>;
    expect(lignes.length).toBe(3);
    expect(lignes[0].textContent).toContain('Active');
    expect(lignes[1].textContent).toContain('Résolue');
    expect(lignes[2].textContent).toContain('Échouée');
    lignes[1].querySelector<HTMLButtonElement>('button[title="Modifier l’intrigue"]')!.click();
    expect(dialog.open).toHaveBeenCalledWith(IntrigueFormDialog, expect.objectContaining({ data: { aventureId: 'aventure-1', intrigue: objectifs[1] } }));
    selectedAventure.set({ id: 'aventure-1', objectifs: [{ ...objectifs[1], description: 'Graal retrouvé' }] });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Graal retrouvé');
  });

  it('selects a new route adventure without displaying the previous adventure list', async () => {
    selectedAventure.set({ id: 'aventure-1', objectifs: [{ id: 'i', description: 'Ancienne intrigue', statut: 'ACTIVE' }] });
    const fixture = TestBed.createComponent(Intrigues);
    await fixture.whenStable();
    params.next(convertToParamMap({ id: 'aventure-2' }));
    await fixture.whenStable();
    expect(store.select).toHaveBeenLastCalledWith('aventure-2');
    expect(fixture.nativeElement.querySelector('ul li')).toBeNull();
    expect(fixture.nativeElement.querySelector('button').disabled).toBe(true);
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('updates weight by id and retains the displayed weight on failure', async () => {
    const intrigue = { id: 'i1', description: 'Trouver le Graal', statut: 'ACTIVE', ponderation: 2 };
    selectedAventure.set({ id: 'aventure-1', objectifs: [intrigue] });
    const fixture = TestBed.createComponent(Intrigues);
    await fixture.whenStable();
    const http = TestBed.inject(HttpTestingController);
    const plus = fixture.nativeElement.querySelector('app-ponderation button[aria-label^="Augmenter"]') as HTMLButtonElement;
    plus.click();
    await fixture.whenStable();
    expect(plus.disabled).toBe(true);
    const request = http.expectOne('http://localhost:8081/aventure/aventure-1/objectif/i1/ponderation');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ ponderation: 3 });
    request.flush(null, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-ponderation').textContent).toContain('2/3');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeTruthy();
    expect(store.loadAll).not.toHaveBeenCalled();
    plus.click();
    http.expectOne('http://localhost:8081/aventure/aventure-1/objectif/i1/ponderation').flush(null);
    expect(store.loadAll).toHaveBeenCalledOnce();
  });

});
