import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AventureStore } from '../aventures/aventure.store';
import { UniversService } from './univers.service';
import { PresentationUnivers } from './presentation-univers';
import { Univers } from '../common/univers.model';

describe('Présentation d’un univers', () => {
  const historique: Univers = { id: 'u1', nom: 'Monde', description: 'Description historique', archive: false };
  const service = { consulter: vi.fn(), modifierPresentation: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    service.consulter.mockReturnValue(of(historique));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { params: { id: 'u1' } } } },
        { provide: UniversService, useValue: service },
        { provide: AventureStore, useValue: { selectedAventure: () => undefined, resetSelected: vi.fn() } },
      ],
    });
  });

  it('conserve la description existante et permet une édition indépendante', async () => {
    const fixture = TestBed.createComponent(PresentationUnivers);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    expect(fixture.nativeElement.textContent).toContain('Description historique');
    expect(page.passages()).toEqual([]);
    page.editer();
    const texte = { id: 't', type: 'DESCRIPTION' as const, texteLibre: true, texteRiche: true, texte: '<p><strong>Histoire</strong></p>' };
    const image = { id: 'i', type: 'DESCRIPTION' as const, texte: '', image: 'data:image/png;base64,AAAA' };
    page.brouillon.set([image, texte]);
    const blocs = [{ id: 'i', type: 'IMAGE' as const, texte: '', image: image.image },
      { id: 't', type: 'TEXTE' as const, texte: texte.texte, image: null }];
    service.modifierPresentation.mockReturnValue(of({ ...historique, presentation: blocs }));
    page.enregistrer();
    expect(service.modifierPresentation).toHaveBeenCalledWith('u1', blocs);
    expect(page.edition()).toBe(false);
    expect(page.univers()?.description).toBe('Description historique');
    expect(page.passages().map(p => p.id)).toEqual(['i', 't']);
  });

  it('conserve le brouillon en cas d’échec et refuse les images intégrées au HTML', async () => {
    const fixture = TestBed.createComponent(PresentationUnivers);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    page.editer();
    page.brouillon.set([{ id: 't', type: 'DESCRIPTION', texteLibre: true, texteRiche: true, texte: '<p><img src="https://example.com/image.jpg"></p>' }]);
    page.enregistrer();
    expect(service.modifierPresentation).not.toHaveBeenCalled();
    const brouillon = [{ id: 't', type: 'DESCRIPTION' as const, texteLibre: true, texteRiche: true, texte: '<p>Histoire</p>' }];
    page.brouillon.set(brouillon);
    service.modifierPresentation.mockReturnValue(throwError(() => new Error('Erreur')));
    page.enregistrer();
    expect(page.edition()).toBe(true);
    expect(page.brouillon()).toEqual(brouillon);
    expect(page.erreur()).toContain('conservées');
    page.annuler();
    expect(page.passages()).toEqual([]);
  });
});
