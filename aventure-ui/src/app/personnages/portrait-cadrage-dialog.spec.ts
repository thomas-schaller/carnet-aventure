import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { PortraitCadrageDialog } from './portrait-cadrage-dialog';

// A wide source: tests cover the overflow math used by both preview and saved portrait.
describe('PortraitCadrageDialog', () => {
  const dialog = { close: vi.fn() };
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({ imports: [PortraitCadrageDialog], providers: [
      { provide: MAT_DIALOG_DATA, useValue: { image: 'data:image/png;base64,test', nom: 'Arthur', cadrage: { zoom: 2, x: 30, y: 70 } } },
      { provide: MatDialogRef, useValue: dialog },
    ] });
  });

  function ouvrir() {
    const fixture = TestBed.createComponent(PortraitCadrageDialog);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.charger({ target: { naturalWidth: 800, naturalHeight: 400 } } as unknown as Event);
    return { fixture, component };
  }

  it('restores framing, clamps zoom, resets and saves without changing the source', () => {
    const { fixture, component } = ouvrir();
    expect(component.cadrage()).toEqual({ zoom: 2, x: 30, y: 70 });
    component.zoomer(8);
    expect(component.cadrage().zoom).toBe(4);
    component.zoomer(0);
    expect(component.cadrage().zoom).toBe(1);
    component.reinitialiser();
    component.zoomer(1.5);
    fixture.detectChanges();
    const preview = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(preview.style.transform).toBe('scale(1.5)');
    expect(preview.style.objectPosition).toBe('50% 50%');
    expect(preview.getAttribute('src')).toBe(component.data.image);
    component.enregistrer();
    expect(dialog.close).toHaveBeenCalledExactlyOnceWith({ zoom: 1.5, x: 50, y: 50 });
  });

  it('drags within bounds and respects the axis without overflow at minimum zoom', () => {
    const { component } = ouvrir();
    const frame = { focus: vi.fn(), setPointerCapture: vi.fn(), getBoundingClientRect: () => ({ width: 200, height: 200 }) };
    const event = (x: number, y: number) => ({ currentTarget: frame, pointerId: 1, pointerType: 'mouse', button: 0,
      clientX: x, clientY: y, preventDefault: vi.fn() }) as unknown as PointerEvent;
    component.reinitialiser();
    component.commencer(event(100, 100));
    component.deplacer(event(200, 200));
    expect(component.cadrage()).toEqual({ zoom: 1, x: 0, y: 50 });
    component.deplacer(event(-1000, -1000));
    expect(component.cadrage()).toEqual({ zoom: 1, x: 100, y: 50 });
    component.zoomer(2);
    component.deplacer(event(1000, 1000));
    expect(component.cadrage()).toEqual({ zoom: 2, x: 0, y: 0 });
  });

  it('supports keyboard positioning and blocks saving unreadable images', () => {
    const { component } = ouvrir();
    component.clavier(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    expect(component.cadrage().y).toBe(68);
    component.erreur.set('Impossible de lire cette image.');
    component.enregistrer();
    expect(dialog.close).not.toHaveBeenCalled();
  });
});
