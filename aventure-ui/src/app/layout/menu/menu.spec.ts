import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { Menu } from './menu';
import { AventureStore } from '../../aventures/aventure.store';

@Component({ template: '' })
class Page {}

@Component({ imports: [Menu, RouterOutlet], template: '<app-menu /><router-outlet />' })
class Layout {}

describe('Menu navigation', () => {
  const selectedAventure = signal<{ id: string } | undefined>(undefined);

  beforeEach(() => {
    selectedAventure.set(undefined);
    TestBed.configureTestingModule({
      imports: [Layout],
      providers: [
        provideRouter([
          { path: 'aventure/:id/journal', component: Page },
          { path: 'aventure/:id/intrigues', component: Page },
          { path: 'aventure/:id/personnages', component: Page },
          { path: 'aventure/:id/scene/:sceneId', component: Page },
          { path: 'aventure/:id', component: Page },
          { path: '', component: Page },
        ]),
        { provide: AventureStore, useValue: { selectedAventure } },
      ],
    });
  });

  function link(element: HTMLElement, label: string) {
    return Array.from(element.querySelectorAll('nav a')).find(a => a.textContent?.includes(label)) as HTMLAnchorElement;
  }

  it('navigates between characters, intrigues and scenes and marks the active section', async () => {
    selectedAventure.set({ id: 'aventure-1' });
    const fixture = TestBed.createComponent(Layout);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/aventure/aventure-1/scene/scene-1');
    await fixture.whenStable();
    const scenes = link(fixture.nativeElement, 'Scènes');
    const personnages = link(fixture.nativeElement, 'Personnages');
    const intrigues = link(fixture.nativeElement, 'Intrigues');
    expect(scenes.getAttribute('href')).toBe('/aventure/aventure-1');
    expect(scenes.getAttribute('aria-current')).toBe('page');
    expect(personnages.getAttribute('href')).toBe('/aventure/aventure-1/personnages');
    personnages.click();
    await fixture.whenStable();
    expect(router.url).toBe('/aventure/aventure-1/personnages');
    expect(personnages.getAttribute('aria-current')).toBe('page');
    expect(scenes.hasAttribute('aria-current')).toBe(false);
    intrigues.click();
    await fixture.whenStable();
    expect(router.url).toBe('/aventure/aventure-1/intrigues');
    expect(intrigues.getAttribute('aria-current')).toBe('page');
    expect(personnages.hasAttribute('aria-current')).toBe(false);
    const journal = link(fixture.nativeElement, 'Journal');
    journal.click();
    await fixture.whenStable();
    expect(router.url).toBe('/aventure/aventure-1/journal');
    expect(journal.getAttribute('aria-current')).toBe('page');
    expect(intrigues.hasAttribute('aria-current')).toBe(false);
    scenes.click();
    await fixture.whenStable();
    expect(router.url).toBe('/aventure/aventure-1');
    expect(scenes.getAttribute('aria-current')).toBe('page');
  });

  it('disables the links without an adventure and updates their destinations when selection changes', async () => {
    const fixture = TestBed.createComponent(Layout);
    await fixture.whenStable();
    const scenes = link(fixture.nativeElement, 'Scènes');
    const personnages = link(fixture.nativeElement, 'Personnages');
    const intrigues = link(fixture.nativeElement, 'Intrigues');
    expect(scenes.hasAttribute('href')).toBe(false);
    expect(personnages.getAttribute('aria-disabled')).toBe('true');
    expect(intrigues.hasAttribute('href')).toBe(false);
    expect(intrigues.getAttribute('aria-disabled')).toBe('true');
    selectedAventure.set({ id: 'aventure-2' });
    await fixture.whenStable();
    expect(scenes.getAttribute('href')).toBe('/aventure/aventure-2');
    expect(personnages.getAttribute('href')).toBe('/aventure/aventure-2/personnages');
    expect(intrigues.getAttribute('href')).toBe('/aventure/aventure-2/intrigues');
    expect(personnages.hasAttribute('aria-disabled')).toBe(false);
    selectedAventure.set(undefined);
    await fixture.whenStable();
    expect(personnages.hasAttribute('href')).toBe(false);
    expect(intrigues.hasAttribute('href')).toBe(false);
  });
});
