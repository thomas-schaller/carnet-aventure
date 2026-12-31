import { GenerateurMotsStore } from '../../common/generateur-mots.store';
import { generateurMotsDisponible } from '../../../testing/generateur-mots.stub';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, Subject } from 'rxjs';
import { SceneForm } from './scene-form';
import { AventureStore } from '../../aventures/aventure.store';

const scene = { id: 'scene-1', titre: 'La clairière', description: '<p>La forêt</p><p><img src="data:image/png;base64,aW1hZ2U="></p>', numeroScene: 3 };

describe('SceneForm', () => {
  const store = { selectedAventure: signal({ id: 'a1', chaosFactor: 5, scenes: [scene] }), addScene: vi.fn(), updateScene: vi.fn() };
  beforeEach(async () => {
    vi.clearAllMocks();
    store.updateScene.mockReturnValue(of(undefined));
    store.addScene.mockReturnValue(of(undefined));
    await TestBed.configureTestingModule({
      imports: [SceneForm], providers: [{ provide: GenerateurMotsStore, useValue: generateurMotsDisponible() },provideHttpClient(), provideHttpClientTesting(), { provide: AventureStore, useValue: store }],
    }).compileComponents();
  });

  it('creates a scene without an identifier', async () => {
    const fixture = TestBed.createComponent(SceneForm);
    await fixture.whenStable();
    fixture.componentInstance.titre.setValue('Nouvelle scène');
    fixture.componentInstance.submit();
    expect(store.addScene).not.toHaveBeenCalled();
    fixture.componentInstance.maitrise.setValue('MAITRISEE');
    fixture.componentInstance.submit();
    expect(store.addScene).toHaveBeenCalledWith({ titre: 'Nouvelle scène', description: '', numeroScene: 1, maitrise: 'MAITRISEE', passages: [] });
    expect(store.updateScene).not.toHaveBeenCalled();
  });

  it('prefills and saves the scene, preserving its identity and number', async () => {
    const fixture = TestBed.createComponent(SceneForm);
    fixture.componentRef.setInput('sceneId', scene.id);
    await fixture.whenStable();
    const form = fixture.componentInstance;
    expect(form.titre.value).toBe(scene.titre);
    expect(form.description.value).toBe('');
    expect(form.passages[0]).toMatchObject({ texte: scene.description, texteLibre: true, texteRiche: true });
    form.titre.setValue('Titre modifié');
    const saved = vi.fn();
    form.saved.subscribe(saved);
    form.submit();
    expect(store.updateScene).toHaveBeenCalledWith({ ...scene, titre: 'Titre modifié', description: '', passages: form.passages });
    expect(saved).toHaveBeenCalledOnce();
    expect(scene.titre).toBe('La clairière');
    expect(store.addScene).not.toHaveBeenCalled();
  });

  it('keeps edits open while saving and on error', async () => {
    const request = new Subject<void>();
    store.updateScene.mockReturnValue(request);
    const fixture = TestBed.createComponent(SceneForm);
    fixture.componentRef.setInput('sceneId', scene.id);
    await fixture.whenStable();
    const form = fixture.componentInstance;
    const saved = vi.fn();
    form.saved.subscribe(saved);
    form.description.setValue('Brouillon');
    form.submit();
    expect(form.saving).toBe(true);
    expect(saved).not.toHaveBeenCalled();
    request.error(new Error('Échec'));
    expect(form.saving).toBe(false);
    expect(form.error).toBeTruthy();
    expect(form.description.value).toBe('Brouillon');
    expect(saved).not.toHaveBeenCalled();
  });

  it('generates scene inspiration without replacing the draft and keeps it after a generator error', async () => {
    const fixture = TestBed.createComponent(SceneForm); await fixture.whenStable();
    const http = TestBed.inject(HttpTestingController); const c = fixture.componentInstance;
    c.description.setValue('<p>Brouillon</p>'); c.genererMots({ tableMots: 'description1', secondeTableMots: 'description2' });
    http.expectOne('http://localhost:8081/aventure/a1/journal').flush({ numeroScene: 1, chaos: 5, entrees: [], resume: '' });
    const failed = http.expectOne('http://localhost:8081/aventure/a1/journal');
    expect(failed.request.body).toMatchObject({ type: 'MOTS', tableMots: 'description1', secondeTableMots: 'description2', contexteMots: 'INITIALISATION' });
    failed.flush(null, { status: 503, statusText: 'Unavailable' });
    expect(c.description.value).toBe('<p>Brouillon</p>');
    c.genererMots({ tableMots: 'description1', secondeTableMots: 'description2' });
    http.expectOne('http://localhost:8081/aventure/a1/journal').flush({ numeroScene: 1, chaos: 5, entrees: [], resume: '' });
    const retry = http.expectOne('http://localhost:8081/aventure/a1/journal');
    expect(retry.request.body.id).toBe(failed.request.body.id);
    retry.flush({ numeroScene: 1, chaos: 5, resume: '', entrees: [{ id: retry.request.body.id, contenu: 'Sombre — Fragile' }] });
    expect(c.description.value).toBe('<p>Brouillon</p>');
    expect(c.passages.at(-1)).toMatchObject({ texte: '<p>Sombre — Fragile</p>', texteRiche: true });
    http.verify();
  });

});
