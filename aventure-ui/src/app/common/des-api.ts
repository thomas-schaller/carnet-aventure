import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { HttpDiceRollerAdapter } from '@thomas-schaller/dice-adapter-http';
import type { GroupeDesTest, TirageTestPort } from '@thomas-schaller/personnage-core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './api-base-url';

@Injectable({ providedIn: 'root' })
export class DesApi implements TirageTestPort {
  private http = inject(HttpClient);
  private base = inject(API_BASE_URL);
  private moteur = new HttpDiceRollerAdapter(this.http, '/des/api/v1');
  tirerCaracteristiques(aventure: string, personnage: string) {
    return this.http.post<number[][]>(`${this.base}/aventure/${aventure}/personnage/${personnage}/tirages-caracteristiques`, {});
  }

  tirerTest(groupes: GroupeDesTest[]): Observable<number[][]> {
    return new Observable(subscriber => {
      const controle = new AbortController();
      this.moteur.roll({ groups: groupes.map(g => ({ ...g, modifier: 0 })) }, controle.signal)
        .then(resultat => {
          if (resultat.groups.length !== groupes.length || resultat.groups.some((g, i) =>
            g.faces !== groupes[i].faces || g.values.length !== groupes[i].quantity ||
            g.values.some(v => !Number.isInteger(v) || v < 1 || v > g.faces) ||
            g.modifier !== 0 || g.values.reduce((somme, v) => somme + v, 0) !== g.total) ||
            resultat.groups.reduce((somme, g) => somme + g.total, 0) !== resultat.total) {
            throw new Error('Résultat de tirage invalide.');
          }
          subscriber.next(resultat.groups.map(g => [...g.values]));
          subscriber.complete();
        })
        .catch(erreur => { if (!subscriber.closed) subscriber.error(erreur); });
      return () => controle.abort();
    });
  }
}
