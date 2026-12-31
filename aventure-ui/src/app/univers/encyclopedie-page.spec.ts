import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AventureStore } from '../aventures/aventure.store';
import { UniversService } from './univers.service';
import { EncyclopedieService } from './encyclopedie.service';
import { EncyclopediePage } from './encyclopedie-page';

describe('EncyclopediePage', () => {
  it('charge les catégories et les articles de l’univers, puis ajoute une catégorie', async () => {
    const service = {
      categories: vi.fn().mockReturnValue(of([{ id: 'c', universId: 'u', nom: 'Histoire' }])),
      articles: vi.fn().mockReturnValue(of([{ id: 'a', categorieId: 'c', titre: 'Origines' }])),
      creerCategorie: vi.fn().mockReturnValue(of({ id: 'd', universId: 'u', nom: 'Religions' })),
    };
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), { provide: ActivatedRoute, useValue: { snapshot: { params: { id: 'u' } } } },
      { provide: AventureStore, useValue: { resetSelected: vi.fn() } },
      { provide: UniversService, useValue: { consulter: () => of({ id: 'u', nom: 'Monde', description: '', archive: false }) } },
      { provide: EncyclopedieService, useValue: service },
    ] });
    const fixture = TestBed.createComponent(EncyclopediePage);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    expect(page.articlesCategorie('c').map(a => a.titre)).toEqual(['Origines']);
    page.nomCategorie.set('Religions');
    page.enregistrerCategorie();
    expect(service.creerCategorie).toHaveBeenCalledWith('u', 'Religions');
    expect(page.categories().map(c => c.nom)).toEqual(['Histoire', 'Religions']);
  });
});
