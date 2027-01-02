import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_BASE_URL } from '../common/api-base-url';
import { IdentiteNarrative, ResumeIdentiteNarrative, SaisieIdentiteNarrative } from '../common/identite-narrative.model';

@Injectable({ providedIn: 'root' })
export class PersonnagesUniversService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);
  private url(univers: string) { return `${this.base}/univers/${univers}/personnages`; }

  lister(univers: string) { return this.http.get<ResumeIdentiteNarrative[]>(this.url(univers)); }
  consulter(univers: string, id: string) { return this.http.get<IdentiteNarrative>(`${this.url(univers)}/${id}`); }
  creer(univers: string, saisie: SaisieIdentiteNarrative) { return this.http.post<IdentiteNarrative>(this.url(univers), saisie); }
  modifier(univers: string, id: string, saisie: SaisieIdentiteNarrative) { return this.http.put<IdentiteNarrative>(`${this.url(univers)}/${id}`, saisie); }
  retirer(univers: string, id: string) { return this.http.delete<void>(`${this.url(univers)}/${id}`); }
}
