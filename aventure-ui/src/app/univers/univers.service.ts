import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_BASE_URL } from '../common/api-base-url';
import { BlocPresentation, Univers } from '../common/univers.model';

@Injectable({ providedIn: 'root' })
export class UniversService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  lister() {
    return this.http.get<Univers[]>(`${this.base}/univers`);
  }

  consulter(id: string) {
    return this.http.get<Univers>(`${this.base}/univers/${id}`);
  }

  modifierPresentation(id: string, blocs: BlocPresentation[]) {
    return this.http.put<Univers>(`${this.base}/univers/${id}/presentation`, { blocs });
  }

  creer(nom: string, description: string) {
    return this.http.post<Univers>(`${this.base}/univers`, { nom, description });
  }

  modifier(id: string, nom: string, description: string) {
    return this.http.put<Univers>(`${this.base}/univers/${id}`, { nom, description });
  }

  archiver(id: string, archive: boolean) {
    return this.http.put<Univers>(`${this.base}/univers/${id}/archivage`, { archive });
  }

  associer(aventureId: string, universId: string | null) {
    return this.http.put<void>(`${this.base}/aventure/${aventureId}/univers`, { universId });
  }
}
