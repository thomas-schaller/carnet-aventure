import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { API_BASE_URL } from '../common/api-base-url';

import { Lien } from '@thomas-schaller/personnage-core';

@Injectable({ providedIn: 'root' })
export class GestionPersonnageApi {
  private http = inject(HttpClient);
  private base = inject(API_BASE_URL);
  appeler<T>(lien: Lien, body?: unknown, contexte?: { aventure: string; personnage: string }) {
    const prefixe = contexte ? `/aventure/${contexte.aventure}/personnage/${contexte.personnage}` : '';
    return this.http.post<T>(`${this.base}${prefixe}/gestion-personnage/appeler`, {
      href: lien.href, method: lien.method, body,
    });
  }
  rattacher(aventure: string, personnage: string, creationId: string) {
    return this.http.put(`${this.base}/aventure/${aventure}/personnage/${personnage}/fiche`, { creationId });
  }
  creerJoueur(aventure: string, nom: string, creationId: string) {
    return this.http.post<{ id: string }>(`${this.base}/aventure/${aventure}/personnage-joueur`, { nom, creationId });
  }
  configuration() { return this.http.get<EtatGestionPersonnage>(`${this.base}/configuration/gestion-personnage`); }
  configurer(url: string) { return this.http.post<EtatGestionPersonnage>(`${this.base}/configuration/gestion-personnage/tester`, { url }); }
}
export interface EtatGestionPersonnage { url: string; disponible: boolean; message: string; dateTest: string; }
export function messageErreur(erreur: unknown): string {
  if (erreur instanceof HttpErrorResponse) {
    let corps: unknown = erreur.error;
    for (let i = 0; i < 3 && typeof corps === 'string'; i++) {
      const texte = corps.trim();
      try { corps = JSON.parse(texte); } catch { return texte && !texte.startsWith('<') ? texte : messageHttp(erreur.status); }
    }
    if (corps && typeof corps === 'object') {
      const detail = (corps as Record<string, unknown>)['detail'] ?? (corps as Record<string, unknown>)['message'];
      if (typeof detail === 'string' && detail.trim()) return detail;
    }
    return messageHttp(erreur.status);
  }
  return erreur instanceof Error ? erreur.message : 'Le gestionnaire de personnages est indisponible. Réessayez.';
}
function messageHttp(statut: number): string {
  if (statut === 0) return 'Impossible de joindre le serveur. Vérifiez la connexion puis réessayez ; vos choix sont conservés.';
  if (statut === 409) return 'La fiche a été modifiée ailleurs. Rechargez sa version avant de réessayer ; vos saisies sont conservées tant que vous ne rechargez pas.';
  if (statut === 400 || statut === 422) return 'Le gestionnaire a refusé cette sélection. Vérifiez les choix de cette étape puis réessayez.';
  return 'Le gestionnaire de personnages est indisponible. Réessayez ; vos choix sont conservés.';
}

