import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_BASE_URL } from '../common/api-base-url';
import { ArticleEncyclopedique, CategorieEncyclopedique, ResumeArticle, SaisieArticle } from '../common/encyclopedie.model';

@Injectable({ providedIn: 'root' })
export class EncyclopedieService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);
  private url(univers: string) { return `${this.base}/univers/${univers}/encyclopedie`; }

  categories(univers: string) {
    return this.http.get<CategorieEncyclopedique[]>(`${this.url(univers)}/categories`);
  }
  creerCategorie(univers: string, nom: string) {
    return this.http.post<CategorieEncyclopedique>(`${this.url(univers)}/categories`, { nom });
  }
  modifierCategorie(univers: string, id: string, nom: string) {
    return this.http.put<CategorieEncyclopedique>(`${this.url(univers)}/categories/${id}`, { nom });
  }
  articles(univers: string) {
    return this.http.get<ResumeArticle[]>(`${this.url(univers)}/articles`);
  }
  consulterArticle(univers: string, id: string) {
    return this.http.get<ArticleEncyclopedique>(`${this.url(univers)}/articles/${id}`);
  }
  creerArticle(univers: string, saisie: SaisieArticle) {
    return this.http.post<ArticleEncyclopedique>(`${this.url(univers)}/articles`, saisie);
  }
  modifierArticle(univers: string, id: string, saisie: SaisieArticle) {
    return this.http.put<ArticleEncyclopedique>(`${this.url(univers)}/articles/${id}`, saisie);
  }
}
