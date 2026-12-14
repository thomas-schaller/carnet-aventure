import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from './api-base-url';

@Injectable({ providedIn: 'root' })
export class DesApi {
  private http = inject(HttpClient);
  private base = inject(API_BASE_URL);
  tirerCaracteristiques(aventure: string, personnage: string) {
    return this.http.post<number[][]>(`${this.base}/aventure/${aventure}/personnage/${personnage}/tirages-caracteristiques`, {});
  }
}
