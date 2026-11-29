import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, Subject } from 'rxjs';
import { SceneForm } from './scene-form';
import { AventureStore } from '../../aventures/aventure.store';

const scene = { id: 'scene-1', titre: 'La clairière', description: '<p>La forêt</p>', numeroScene: 3, image: 'data:image/png;base64,aW1hZ2U=' };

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
    expect(store.addScene).toHaveBeenCalledWith({ titre: 'Nouvelle scène', description: '', numeroScene: 1, image: null });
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

  it('imports an image, previews it and includes it when creating the scene', async () => {
    const fixture = TestBed.createComponent(SceneForm);
    await fixture.whenStable();
    const form = fixture.componentInstance;
    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [new File(['image'], 'scene.png', { type: 'image/png' })] });
    input.dispatchEvent(new Event('change'));
    expect(form.readingImage).toBe(true);
    await vi.waitFor(() => expect(form.readingImage).toBe(false));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('img')?.getAttribute('src')).toBe(scene.image);
    form.submit();
    expect(store.addScene).toHaveBeenCalledWith(expect.objectContaining({ image: scene.image }));
  });

  it('opens the file picker from a visible button and accepts an image of exactly 5 Mo', async () => {
    const fixture = TestBed.createComponent(SceneForm);
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    const open = vi.spyOn(input, 'click');
    const button = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find(button => button.textContent?.includes('Importer une image'))!;
    expect(button).toBeTruthy();
    expect(input.hidden).toBe(true);
    expect(button.type).toBe('button');
    button.click();
    expect(open).toHaveBeenCalledOnce();
    Object.defineProperty(input, 'files', { value: [new File([new Uint8Array(5 * 1024 * 1024)], 'large.png', { type: 'image/png' })] });
    input.dispatchEvent(new Event('change'));
    expect(fixture.componentInstance.imageError).toBe('');
    expect(fixture.componentInstance.readingImage).toBe(true);
    fixture.destroy();
  });

  it('preserves the saved image until removal is validated', async () => {
    const fixture = TestBed.createComponent(SceneForm);
    fixture.componentRef.setInput('sceneId', scene.id);
    await fixture.whenStable();
    const form = fixture.componentInstance;
    expect(form.image.value).toBe(scene.image);
    form.removeImage();
    expect(scene.image).toBe('data:image/png;base64,aW1hZ2U=');
    form.submit();
    expect(store.updateScene).toHaveBeenCalledWith({ ...scene, image: null });
  });

  for (const file of [new File(['text'], 'scene.txt', { type: 'text/plain' }),
    new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' })]) {
    it(`rejects ${file.name} without replacing the existing image`, async () => {
      const fixture = TestBed.createComponent(SceneForm);
      fixture.componentRef.setInput('sceneId', scene.id);
      await fixture.whenStable();
      const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
      Object.defineProperty(input, 'files', { value: [file] });
      input.dispatchEvent(new Event('change'));
      await fixture.whenStable();
      expect(fixture.componentInstance.imageError).toBeTruthy();
      expect(fixture.componentInstance.image.value).toBe(scene.image);
    });
  }
});
