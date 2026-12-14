import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Navbar } from './navbar';
import { AventureStore } from '../../aventures/aventure.store';

const base = 'http://localhost:8081/aventure';
const definition = { id: 'DND_5E_2024', libelle: 'D&D 2024', caracteristiques: [], competences: [] };

describe('Navbar game system', () => {
  const selectedAventure = signal<any>(undefined);
  const store = { selectedAventure, loadAll: vi.fn() };
  let http: HttpTestingController;

  beforeEach(() => {
    vi.clearAllMocks();
    selectedAventure.set({ id: 'aventure-1', titre: 'Une aventure', personnages: [] });
    TestBed.configureTestingModule({ imports: [Navbar], providers: [
      provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
      { provide: AventureStore, useValue: store },
    ] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('displays the selected system next to the adventure title and follows selection changes', async () => {
    selectedAventure.update(a => ({ ...a, systemeJeu: 'DND_5E_2024' }));
    const fixture = TestBed.createComponent(Navbar);
    http.expectOne(`${base}/systemes-jeu`).flush([definition]);
    await fixture.whenStable();
    const title = fixture.nativeElement.querySelector('h1') as HTMLElement;
    expect(title.textContent).toContain('Une aventure');
    expect(fixture.nativeElement.querySelector('input[type="url"]')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('URL du gestionnaire');
    expect(title.parentElement?.querySelector('[aria-label="Système de jeu"]')?.textContent).toContain('D&D 2024');
    selectedAventure.set(undefined);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[aria-label="Système de jeu"]')).toBeNull();
  });

  it('assigns a game system to a legacy adventure without changing its characters', async () => {
    const fixture = TestBed.createComponent(Navbar);
    http.expectOne(`${base}/systemes-jeu`).flush([definition]);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    expect(component.definition()).toBeUndefined();
    component.systeme.setValue('DND_5E_2024');
    component.choisirSysteme();
    const request = http.expectOne(`${base}/aventure-1/systeme-jeu`);
    expect(request.request.body).toEqual({ systemeJeu: 'DND_5E_2024' });
    request.flush(null);
    expect(store.loadAll).toHaveBeenCalledOnce();
  });
});
