import { Component } from '@angular/core';
import { routes } from './app.routes';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NavigationError, provideRouter, Router } from '@angular/router';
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

@Component({ template: '' })
class PageVide {}

it('partage le même panneau entre Journal et Scènes et le retire ailleurs', async () => {
  TestBed.configureTestingModule({
    imports: [App],
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(
      routes.map(({path,data}) => ({path,data,component:PageVide})),
    )],
  });
  const fixture = TestBed.createComponent(App);
  const router = TestBed.inject(Router);
  const host = fixture.nativeElement as HTMLElement;
  fixture.detectChanges();
  TestBed.inject(HttpTestingController).match(() => true).forEach(req => req.flush([]));
  async function visiter(url: string) {
    await router.navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
  }
  await visiter('/aventure/a/journal');
  const bouton = host.querySelector<HTMLButtonElement>('app-lanceur button')!;
  bouton.click();
  const panneau = host.querySelector('dice-roller');
  expect(panneau).not.toBeNull();
  for (const url of ['/aventure/a', '/aventure/a/scene/nouvelle', '/aventure/a/scene/42', '/aventure/a/journal']) {
    await visiter(url);
    expect(host.querySelector('dice-roller')).toBe(panneau);
    expect(host.querySelector('aside')?.hidden).toBe(false);
  }
  for (const url of ['/aventure/a/intrigues', '/aventure/a/personnages', '/configuration', '/']) {
    await visiter(url);
    expect(host.querySelector('app-lanceur')).toBeNull();
  }
});
