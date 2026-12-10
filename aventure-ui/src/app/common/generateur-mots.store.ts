import { API_BASE_URL } from './api-base-url';
import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

export interface EtatGenerateurMots {
  url: string; disponible: boolean; tables: string[]; message: string; dateTest: string;
}
@Injectable({ providedIn: 'root' })
export class GenerateurMotsStore {
  private http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL) + '/configuration/generateur-mots';
  etat = signal<EtatGenerateurMots | null>(null);
  urlSaisie = signal('');
  chargement = signal(false);
  erreur = signal('');
  private charge = false;
  tables = computed(() => this.etat()?.disponible && this.urlSaisie().trim() === this.etat()?.url ? this.etat()!.tables : []);
  peutGenerer = computed(() => !this.chargement() && this.tables().length > 0);
  charger() {
    if (this.charge || this.chargement()) return;
    this.chargement.set(true); this.erreur.set('');
    this.http.get<EtatGenerateurMots>(this.base).subscribe({
      next: etat => this.recevoir(etat), error: erreur => this.echec(erreur),
    });
  }
  tester() {
    if (this.chargement() || !this.urlSaisie().trim()) return;
    this.chargement.set(true); this.erreur.set('');
    this.http.post<EtatGenerateurMots>(`${this.base}/tester`, { url: this.urlSaisie().trim() }).subscribe({
      next: etat => this.recevoir(etat), error: erreur => this.echec(erreur),
    });
  }
  signalerIndisponibilite(message: string) {
    this.etat.update(etat => etat ? { ...etat, disponible: false, tables: [], message } : etat);
  }
  private recevoir(etat: EtatGenerateurMots) {
    this.etat.set(etat); this.urlSaisie.set(etat.url); this.charge = true;
    this.chargement.set(false); this.erreur.set('');
  }
  private echec(erreur: HttpErrorResponse) {
    this.chargement.set(false);
    this.signalerIndisponibilite('Connexion au générateur à vérifier.');
    this.erreur.set(typeof erreur.error === 'string' ? erreur.error : 'Impossible de contacter le carnet pour vérifier le générateur. Réessayez.');
  }
}
