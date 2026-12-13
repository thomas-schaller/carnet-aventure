import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { API_BASE_URL } from '../common/api-base-url';

export interface Lien { href: string; method: string; }
export interface Schema {
  type?: string | string[]; title?: string; enum?: (string | number | null)[];
  properties?: Record<string, Schema>; required?: string[]; items?: Schema;
  additionalProperties?: Schema | boolean; propertyNames?: Schema; minimum?: number;
  'x-labels'?: Record<string, string>;
}
export interface Action extends Lien {
  id: string; label: string; requestSchema?: Schema; defaults: Record<string, unknown>;
  available?: boolean; stepIds?: string[];
}
export interface Guide {
  system: string; name: string; links: Record<string, Lien>; actions: Record<string, Action>;
  options?: unknown;
  steps: { id: string; label: string; actionIds: string[] }[]; limitations: string[];
}
export interface Creation {
  id: string; name: string; system: string; version: number; status: string;
  links: Record<string, Lien>; actions: Record<string, Action>; nextActionIds: string[]; data?: unknown;
}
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
  configuration() { return this.http.get<EtatGestionPersonnage>(`${this.base}/configuration/gestion-personnage`); }
  configurer(url: string) { return this.http.post<EtatGestionPersonnage>(`${this.base}/configuration/gestion-personnage/tester`, { url }); }
}
export interface EtatGestionPersonnage { url: string; disponible: boolean; message: string; dateTest: string; }
export function messageErreur(erreur: unknown): string {
  if (erreur instanceof HttpErrorResponse) {
    if (typeof erreur.error === 'string') return erreur.error;
    const detail = erreur.error?.detail ?? erreur.error?.message;
    if (typeof detail === 'string') return detail;
  }
  return erreur instanceof Error ? erreur.message : 'Le gestionnaire de personnages est indisponible. Réessayez.';
}
export function libelleChamp(nom: string): string {
  const noms: Record<string, string> = {
    name: 'Nom', nom: 'Nom', system: 'Système', characterClass: 'Classe', species: 'Espèce',
    background: 'Historique', culture: 'Culture', vocation: 'Vocation', age: 'Âge',
    attributeSet: 'Profil des attributs', oneRingAttributeSet: 'Profil des attributs',
    method: 'Méthode', scores: 'Scores', assignments: 'Répartition', preparation: 'Préparation',
    dnd: 'D&D', oneRing: 'Anneau Unique', origin: 'Origine', abilities: 'Caractéristiques',
    calculated: 'Valeurs calculées', data: 'Données', donnees: 'Choix enregistrés',
    level: 'Niveau', experience: 'Expérience', choices: 'Choix', choice: 'Choix',
  };
  return noms[nom] ?? nom.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ').toLocaleLowerCase('fr');
}
