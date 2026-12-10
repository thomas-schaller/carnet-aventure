import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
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
});
