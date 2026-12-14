import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NavigationError, provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { RepriseNavigation } from './common/reprise-navigation';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [App], providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
    ] }).compileComponents();
  });
  async function ouvrir() {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).match(() => true).forEach(requete => requete.flush([]));
    await fixture.whenStable();
    return fixture;
  }
  it('creates the application shell', async () => {
    expect((await ouvrir()).componentInstance).toBeTruthy();
  });
  it('renders the title, appearance selector and keyboard skip link', async () => {
    const element = (await ouvrir()).nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain("Carnet d'aventures");
    expect(element.querySelector('app-theme-picker')).toBeTruthy();
    expect(element.querySelector('a[href="#contenu"]')).toBeTruthy();
  });
  it('propose une reprise explicite lorsqu’un écran ne peut plus charger son module', async () => {
    const fixture = await ouvrir(), reprise = TestBed.inject(RepriseNavigation);
    const recharger = vi.spyOn(reprise, 'recharger').mockImplementation(() => {});
    try {
      reprise.traiter(new NavigationError(1, '/configuration', new TypeError('error loading dynamically imported module: chunk-ancien.js')));
      fixture.detectChanges();
      const alerte = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
      expect(alerte.textContent).toContain('Cet écran n’a pas pu être chargé');
      const avant = recharger.mock.calls.length;
      alerte.querySelector('button')!.click();
      expect(recharger).toHaveBeenCalledTimes(avant + 1);
    } finally { sessionStorage.removeItem('carnet:reprise-module'); recharger.mockRestore(); }
  });
});
