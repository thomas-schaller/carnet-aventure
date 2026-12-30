import { GenerateurMotsStore } from '../../common/generateur-mots.store';
import { generateurMotsDisponible } from '../../../testing/generateur-mots.stub';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { routes } from '../../app.routes';
import { SceneCreate } from './scene-create';
import { SceneForm } from '../scene-form/scene-form';

const base = 'http://localhost:8081';
const aventure = { id: 'aventure-1', titre: 'Voyage', notes: '', scenes: [] };

describe('Scene creation', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [{ provide: GenerateurMotsStore, useValue: generateurMotsDisponible() },
      provideRouter(routes), provideHttpClient(), provideHttpClientTesting(),
    ] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  async function openForm() {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/aventure/aventure-1/scene/nouvelle', SceneCreate);
    http.expectOne(`${base}/aventure/all`).flush([aventure]);
    await harness.fixture.whenStable();
    const form = harness.routeDebugElement!.query(By.directive(SceneForm)).componentInstance as SceneForm;
    expect(form.sceneId()).toBeUndefined();
    expect(form.titre.value).toBe('');
    return { harness, form };
  }

  it('creates in the routed adventure and returns to its refreshed list', async () => {
    const { harness, form } = await openForm();
    form.titre.setValue('Un départ');
    form.description.setValue('<p>La forêt</p><p><img src="data:image/png;base64,aW1hZ2U="></p>');
    form.maitrise.setValue('MAITRISEE');
    form.submit();
    const creation = http.expectOne(`${base}/aventure/aventure-1/scene`);
    expect(creation.request.method).toBe('POST');
    expect(creation.request.body).toEqual({ titre: 'Un départ', description: '<p>La forêt</p><p><img src="data:image/png;base64,aW1hZ2U="></p>', numeroScene: 1, maitrise: 'MAITRISEE', passages: [] });
    expect(form.saving).toBe(true);
    creation.flush(null);
    http.expectOne(`${base}/aventure/all`).flush([{ ...aventure, scenes: [
      { id: 'scene-1', titre: 'Un départ', description: '<p>La forêt</p><p><img src="data:image/png;base64,aW1hZ2U="></p>', numeroScene: 1 },
    ] }]);
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector('app-scene-form')).toBeNull();
    expect(harness.routeNativeElement!.querySelector('app-scene-card a')?.getAttribute('href'))
      .toBe('/aventure/aventure-1/scene/scene-1');
  }, 15000);

  it('cancels creation without sending a scene', async () => {
    const { harness, form } = await openForm();
    form.titre.setValue('Brouillon');
    Array.from(harness.routeNativeElement!.querySelectorAll('button'))
      .find(button => button.textContent?.includes('Annuler'))!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector('app-scene-form')).toBeNull();
    expect(harness.routeNativeElement!.textContent).toContain('Aucune scène disponible');
    http.expectNone(`${base}/aventure/aventure-1/scene`);
  }, 15000);

  it('keeps the form and its contents when creation fails', async () => {
    const { harness, form } = await openForm();
    form.titre.setValue('Brouillon');
    form.maitrise.setValue('MAITRISEE');
    form.submit();
    http.expectOne(`${base}/aventure/aventure-1/scene`).flush('Erreur', { status: 500, statusText: 'Error' });
    await harness.fixture.whenStable();
    expect(form.saving).toBe(false);
    expect(form.titre.value).toBe('Brouillon');
    expect(harness.routeNativeElement!.querySelector('[role="alert"]')?.textContent).toContain('Impossible');
  }, 15000);
});
