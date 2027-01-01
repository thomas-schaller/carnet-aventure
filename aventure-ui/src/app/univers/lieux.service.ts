import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_BASE_URL } from '../common/api-base-url';
import { Lieu, ResumeLieu, SaisieLieu } from '../common/lieu.model';

@Injectable({ providedIn: 'root' })
export class LieuxService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);
  private url(univers: string) { return `${this.base}/univers/${univers}/lieux`; }

  lister(univers: string) { return this.http.get<ResumeLieu[]>(this.url(univers)); }
  consulter(univers: string, id: string) { return this.http.get<Lieu>(`${this.url(univers)}/${id}`); }
  creer(univers: string, saisie: SaisieLieu) { return this.http.post<Lieu>(this.url(univers), saisie); }
  modifier(univers: string, id: string, saisie: SaisieLieu) { return this.http.put<Lieu>(`${this.url(univers)}/${id}`, saisie); }
  retirer(univers: string, id: string) { return this.http.delete<void>(`${this.url(univers)}/${id}`); }
}
