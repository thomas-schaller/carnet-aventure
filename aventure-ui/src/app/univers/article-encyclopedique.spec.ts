import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AventureStore } from '../aventures/aventure.store';
import { EncyclopedieService } from './encyclopedie.service';
import { ArticleEncyclopediquePage } from './article-encyclopedique';
import { ArticleEncyclopedique } from '../common/encyclopedie.model';

describe('ArticleEncyclopediquePage', () => {
  const article: ArticleEncyclopedique = { id: 'a', universId: 'u', categorieId: 'c', titre: 'Origines', blocs: [] };
  const service = { consulterArticle: vi.fn(), categories: vi.fn(), modifierArticle: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    service.consulterArticle.mockReturnValue(of(article));
    service.categories.mockReturnValue(of([{ id: 'c', universId: 'u', nom: 'Histoire' }, { id: 'd', universId: 'u', nom: 'Peuples' }]));
    TestBed.configureTestingModule({ providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: 'u', articleId: 'a' })) } },
      { provide: AventureStore, useValue: { resetSelected: vi.fn() } },
      { provide: EncyclopedieService, useValue: service },
    ] });
  });

  it('réutilise le document et permet de déplacer un article en conservant son lien', async () => {
    const fixture = TestBed.createComponent(ArticleEncyclopediquePage);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    expect(page.lien()).toBe('/univers/u/encyclopedie/articles/a');
    page.editer();
    page.categorieId.set('d');
    page.brouillon.set([{ id: 'b', type: 'DESCRIPTION', texteLibre: true, texteRiche: true, texte: '<p>Histoire</p>' }]);
    const blocs = [{ id: 'b', type: 'TEXTE' as const, texte: '<p>Histoire</p>', image: null }];
    service.modifierArticle.mockReturnValue(of({ ...article, categorieId: 'd', blocs }));
    page.enregistrer();
    expect(service.modifierArticle).toHaveBeenCalledWith('u', 'a', { categorieId: 'd', titre: 'Origines', blocs });
    expect(page.article()?.categorieId).toBe('d');
    expect(page.edition()).toBe(false);
    expect(page.lien()).toBe('/univers/u/encyclopedie/articles/a');
  });

  it('conserve les modifications après un échec', async () => {
    const fixture = TestBed.createComponent(ArticleEncyclopediquePage);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    page.editer();
    page.titre.set('Nouvelle histoire');
    service.modifierArticle.mockReturnValue(throwError(() => new Error('Erreur')));
    page.enregistrer();
    expect(page.edition()).toBe(true);
    expect(page.titre()).toBe('Nouvelle histoire');
    expect(page.erreur()).toContain('conservées');
    page.annuler();
    expect(page.article()?.titre).toBe('Origines');
  });
});
