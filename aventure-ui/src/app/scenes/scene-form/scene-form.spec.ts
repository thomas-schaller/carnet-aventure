import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, Subject } from 'rxjs';
import { SceneForm } from './scene-form';
import { AventureStore } from '../../aventures/aventure.store';

const scene = { id: 'scene-1', titre: 'La clairière', description: '<p>La forêt</p><p><img src="data:image/png;base64,aW1hZ2U="></p>', numeroScene: 3 };

describe('SceneForm', () => {
  const store = { selectedAventure: signal({ scenes: [scene] }), addScene: vi.fn(), updateScene: vi.fn() };
  beforeEach(async () => {
    vi.clearAllMocks();
    store.updateScene.mockReturnValue(of(undefined));
    store.addScene.mockReturnValue(of(undefined));
    await TestBed.configureTestingModule({
      imports: [SceneForm], providers: [{ provide: AventureStore, useValue: store }],
    }).compileComponents();
  });

  it('creates a scene without an identifier', async () => {
    const fixture = TestBed.createComponent(SceneForm);
    await fixture.whenStable();
    fixture.componentInstance.titre.setValue('Nouvelle scène');
    fixture.componentInstance.submit();
    expect(store.addScene).toHaveBeenCalledWith({ titre: 'Nouvelle scène', description: '', numeroScene: 1 });
    expect(store.updateScene).not.toHaveBeenCalled();
  });

  it('prefills and saves the scene, preserving its identity and number', async () => {
    const fixture = TestBed.createComponent(SceneForm);
    fixture.componentRef.setInput('sceneId', scene.id);
    await fixture.whenStable();
    const form = fixture.componentInstance;
    expect(form.titre.value).toBe(scene.titre);
    expect(form.description.value).toBe(scene.description);
    form.titre.setValue('Titre modifié');
    const saved = vi.fn();
    form.saved.subscribe(saved);
    form.submit();
    expect(store.updateScene).toHaveBeenCalledWith({ ...scene, titre: 'Titre modifié' });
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

});
