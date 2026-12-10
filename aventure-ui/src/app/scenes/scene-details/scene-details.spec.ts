import { GenerateurMotsStore } from '../../common/generateur-mots.store';
import { generateurMotsDisponible } from '../../../testing/generateur-mots.stub';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import { SceneDetails } from './scene-details';
import { SceneForm } from '../scene-form/scene-form';
import { AventureDetails } from '../../aventures/aventure-details/aventure-details';
import { AventureStore } from '../../aventures/aventure.store';

describe('SceneDetails', () => {
  function setupStore() {
    const selectedAventure = signal({ scenes: [
      { id: 'scene-2', titre: 'Le château', description: '<p>Des tours</p>', numeroScene: 2 },
      { id: 'scene-1', titre: 'La clairière', description: '<p>La forêt</p><p><img src="data:image/png;base64,aW1hZ2U="></p>', numeroScene: 1 },
    ] });
    return {
      selectedAventure, loading: signal(false), select: vi.fn(),
      updateScene: vi.fn(scene => {
        selectedAventure.update(aventure => ({ scenes: aventure.scenes.map(s => s.id === scene.id ? scene : s) }));
        return of(undefined);
      }),
    };
  }
  let store: ReturnType<typeof setupStore>;
  beforeEach(async () => {
    store = setupStore();
    await TestBed.configureTestingModule({
      providers: [{ provide: GenerateurMotsStore, useValue: generateurMotsDisponible() },provideHttpClient(),
        provideRouter([
          { path: 'aventure/:id/scene/:sceneId', component: SceneDetails },
          { path: 'aventure/:id', component: AventureDetails },
        ]),
        { provide: AventureStore, useValue: store },
      ],
    }).compileComponents();
  });

  it('loads a scene directly and navigates between scenes in numerical order', async () => {
    const harness = await RouterTestingHarness.create();
    const details = await harness.navigateByUrl('/aventure/aventure-1/scene/scene-1', SceneDetails);
    await harness.fixture.whenStable();
    expect(details.scene()?.titre).toBe('La clairière');
    expect(harness.routeNativeElement!.querySelector('img')?.getAttribute('src')).toBe('data:image/png;base64,aW1hZ2U=');
    expect(store.select).toHaveBeenCalledWith('aventure-1');
    expect(details.previous()).toBeUndefined();
    expect(details.next()?.id).toBe('scene-2');
    const next = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('nav button'))
      .find(button => button.textContent?.includes('Suivante'))!;
    next.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(details.scene()?.id).toBe('scene-2');
    expect(details.previous()?.id).toBe('scene-1');
    expect(details.next()).toBeUndefined();
    const create = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('nav button'))
      .find(button => button.textContent?.includes('Nouvelle Scène'))!;
    expect(create).toBeTruthy();
    const following = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('nav button'))
      .find(button => button.textContent?.includes('Suivante'))!;
    expect(following.disabled).toBe(true);
    const back = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('nav button'))
      .find(button => button.textContent?.includes('Toutes les scènes'))!;
    back.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelectorAll('app-scene-card').length).toBe(2);
    const sceneLink = harness.routeNativeElement!.querySelector<HTMLAnchorElement>('app-scene-card a')!;
    expect(sceneLink.getAttribute('href')).toBe('/aventure/aventure-1/scene/scene-2');
  }, 15000);

  for (const action of ['Annuler', 'Valider']) {
    it(`returns to scene details after ${action}`, async () => {
      const harness = await RouterTestingHarness.create();
      const details = await harness.navigateByUrl('/aventure/aventure-1/scene/scene-1', SceneDetails);
      await harness.fixture.whenStable();
      Array.from(harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('nav button'))
        .find(button => button.textContent?.includes('Modifier'))!.click();
      await harness.fixture.whenStable();
      const form = harness.routeDebugElement!.query(By.directive(SceneForm)).componentInstance as SceneForm;
      expect(form.sceneId()).toBe('scene-1');
      expect(form.titre.value).toBe('La clairière');
      form.titre.setValue('Titre modifié');
      form.description.setValue('<p>Description modifiée</p><p><img src="data:image/png;base64,bmV3"></p>');
      expect(details.scene()?.titre).toBe('La clairière');
      if (action === 'Annuler') {
        const buttons = Array.from(harness.routeNativeElement!.querySelectorAll('button'));
        buttons.find(button => button.textContent?.includes('Annuler'))!.click();
        expect(store.updateScene).not.toHaveBeenCalled();
      } else {
        form.submit();
        expect(store.updateScene).toHaveBeenCalledOnce();
      }
      await harness.fixture.whenStable();
      expect(details.editing()).toBe(false);
      expect(harness.routeNativeElement!.querySelector('app-scene-form')).toBeNull();
      expect(harness.routeNativeElement!.querySelector('h1')!.textContent)
        .toContain(action === 'Annuler' ? 'La clairière' : 'Titre modifié');
      expect(harness.routeNativeElement!.querySelector('img')?.getAttribute('src'))
        .toBe(action === 'Annuler' ? 'data:image/png;base64,aW1hZ2U=' : 'data:image/png;base64,bmV3');
    }, 15000);
  }

  it('handles a missing scene', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/aventure/aventure-1/scene/missing', SceneDetails);
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement!.textContent).toContain('Scène introuvable');
    expect(harness.routeNativeElement!.querySelector('app-scene-form')).toBeNull();
  });
});
