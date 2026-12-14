import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { NavigationError } from '@angular/router';
import { vi } from 'vitest';
import { RepriseNavigation } from './reprise-navigation';

describe('Reprise d’une navigation après remplacement des modules', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => { vi.restoreAllMocks(); sessionStorage.clear(); });
  it('recharge la destination une seule fois après l’erreur Firefox signalée', () => {
    const service = TestBed.inject(RepriseNavigation), recharger = vi.spyOn(service, 'recharger').mockImplementation(() => {});
    service.traiter(new NavigationError(1, '/configuration', new TypeError('error loading dynamically imported module: http://localhost/chunk-ancien.js')));
    expect(service.cible()).toBe(new URL('/configuration', document.baseURI).href); expect(recharger).toHaveBeenCalledTimes(1);
    service.traiter(new NavigationError(2, '/configuration', new TypeError('error loading dynamically imported module: http://localhost/chunk-ancien.js')));
    expect(recharger).toHaveBeenCalledTimes(1); expect(service.cible()).toBeTruthy();
    // La garde survit au rechargement de l’application et couvre aussi une autre route.
    const autre = TestBed.runInInjectionContext(() => new RepriseNavigation());
    const nouvelleReprise = vi.spyOn(autre, 'recharger').mockImplementation(() => {});
    autre.traiter(new NavigationError(3, '/aventure/a/journal', new TypeError('error loading dynamically imported module: autre-module.js')));
    expect(nouvelleReprise).not.toHaveBeenCalled(); expect(autre.cible()).toContain('/aventure/a/journal');
  });
  it('conserve le chemin, les paramètres et le fragment demandés', () => {
    const service = TestBed.inject(RepriseNavigation); vi.spyOn(service, 'recharger').mockImplementation(() => {});
    service.traiter(new NavigationError(1, '/aventure/a/journal?archive=1#notes', new TypeError('Failed to fetch dynamically imported module: chunk-ancien.js')));
    expect(service.cible()).toBe(new URL('/aventure/a/journal?archive=1#notes', document.baseURI).href);
  });
  it('ne recharge pas pour une erreur de code ou une erreur API', () => {
    const service = TestBed.inject(RepriseNavigation), recharger = vi.spyOn(service, 'recharger').mockImplementation(() => {});
    service.traiter(new NavigationError(1, '/configuration', new TypeError('Cannot read properties of undefined')));
    service.traiter(new NavigationError(2, '/configuration', { status: 500, message: 'Serveur indisponible' }));
    expect(recharger).not.toHaveBeenCalled(); expect(service.cible()).toBeNull();
  });
  it('propose une reprise manuelle lorsque le stockage est indisponible', () => {
    const service = TestBed.inject(RepriseNavigation), recharger = vi.spyOn(service, 'recharger').mockImplementation(() => {});
    const fenetre = TestBed.inject(DOCUMENT).defaultView!;
    const stockage = vi.spyOn(fenetre, 'sessionStorage', 'get').mockImplementation(() => { throw new Error('Stockage désactivé'); });
    try { service.traiter(new NavigationError(1, '/configuration', new TypeError('Importing a module script failed.'))); }
    finally { stockage.mockRestore(); }
    expect(recharger).not.toHaveBeenCalled(); expect(service.cible()).toBeTruthy();
  });
});
