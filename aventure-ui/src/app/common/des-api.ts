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
  private readonly moteur = new HttpDiceRollerAdapter(this.http, '/des/api/v1');
  tirerCaracteristiques(aventure: string, personnage: string) {
    return this.http.post<number[][]>(`${this.base}/aventure/${aventure}/personnage/${personnage}/tirages-caracteristiques`, {});
  }
  /** Jet de jeu libre, sans écriture de journal ou modification de fiche. */
  tirerTest(groupes: GroupeDesTest[]): Observable<number[][]> {
    return new Observable(subscriber => {
      const controller = new AbortController();
      this.moteur.roll({ groups: groupes.map(groupe => ({ ...groupe, modifier: 0 })) }, controller.signal)
        .then(resultat => {
          if (resultat.groups.length !== groupes.length ||
              resultat.groups.some((groupe, i) => groupe.faces !== groupes[i].faces ||
                groupe.values.length !== groupes[i].quantity || groupe.modifier !== 0)) {
            throw new Error('Résultat de tirage invalide.');
          }
          subscriber.next(resultat.groups.map(groupe => [...groupe.values]));
          subscriber.complete();
        })
        .catch(error => {
          if (!subscriber.closed) subscriber.error(error);
        });
      return () => controller.abort();
    });
  }
}
