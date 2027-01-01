import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AventureStore } from '../aventures/aventure.store';
import { LieuxService } from './lieux.service';
import { LieuxPage } from './lieux-page';

describe('LieuxPage', () => {
  it('crée un sous-lieu et protège le retrait du parent', async () => {
    const parent = { id: 'p', universId: 'u', parentId: null, nom: 'Région', type: null, blocs: [] };
    const enfant = { id: 'e', universId: 'u', parentId: 'p', nom: 'Ville', type: null, blocs: [] };
    const service = {
      lister: vi.fn().mockReturnValueOnce(of([parent])).mockReturnValue(of([parent, enfant])),
      consulter: vi.fn().mockReturnValue(of(parent)),
      creer: vi.fn().mockReturnValue(of(enfant)),
      retirer: vi.fn().mockReturnValue(of(undefined)),
    };
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), { provide: ActivatedRoute, useValue: { snapshot: { params: { id: 'u' } } } },
      { provide: AventureStore, useValue: { resetSelected: vi.fn() } },
      { provide: LieuxService, useValue: service },
    ] });
    const fixture = TestBed.createComponent(LieuxPage);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    page.consulter('p');
    page.creer('p');
    page.nom.set('Ville');
    page.enregistrer();
    expect(service.creer).toHaveBeenCalledWith('u', { nom: 'Ville', type: null, parentId: 'p', blocs: [] });
    expect(page.arbre().map(l => l.id)).toEqual(['p', 'e']);
    page.consulter('p');
    page.confirmation.set(true);
    page.retirer();
    expect(service.retirer).not.toHaveBeenCalled();
  });
});
