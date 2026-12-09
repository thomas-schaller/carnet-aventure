import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Aventure } from '../common/aventure.model';
import { Scene } from '../common/scene.model';
import { CadrageImage, Personnage } from '../common/personnage.model';
import { SystemeJeu, DefinitionSysteme, FichePersonnage } from '../common/systeme-jeu.model';
import { Observable, tap } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AventureService {
  private baseUrl ='http://localhost:8081'

  httpClient = inject(HttpClient);

  getAventures() {
    const url = `${this.baseUrl}/aventure/all`;
    return this.traceExchange(
      'Chargement des aventures',
      url,
      undefined,
      this.httpClient.get<Aventure[]>(url),
    );
  }

  createAventure(titre: string, systemeJeu: SystemeJeu) {
    const url = `${this.baseUrl}/aventure/creer`;
    const body = { titre, systemeJeu };
    return this.traceExchange(
      'Création d’une aventure',
      url,
      body,
      this.httpClient.post<string>(url, body),
    );
  }

  deleteAventure(id: string) {
    const url = `${this.baseUrl}/aventure/${id}`;
    return this.traceExchange(
      'Suppression d’une aventure',
      url,
      undefined,
      this.httpClient.delete(url),
    );
  }
  
    addObjectif(idAventure: string, description: string) {
    return this.httpClient.post(`${this.baseUrl}/${idAventure}/objectif`, { description });
  }

  addPersonnage(idAventure: string, personnage: Personnage) {
    return this.httpClient.post(`${this.baseUrl}/aventure/${idAventure}/personnage`, personnage);
  }

  getSystemesJeu() {
    return this.httpClient.get<DefinitionSysteme[]>(`${this.baseUrl}/aventure/systemes-jeu`);
  }

  modifierSysteme(id: string, systemeJeu: SystemeJeu) {
    return this.httpClient.put<void>(`${this.baseUrl}/aventure/${id}/systeme-jeu`, { systemeJeu });
  }

  modifierImagePersonnage(id: string, personnageId: string, image: string | null, imageCadrage?: CadrageImage) {
    return this.httpClient.put<void>(`${this.baseUrl}/aventure/${id}/personnage/${personnageId}/image`, { image, ...(imageCadrage ? { imageCadrage } : {}) });
  }

  modifierTypePersonnage(id: string, personnageId: string, estJoueur: boolean) {
    return this.httpClient.put<void>(`${this.baseUrl}/aventure/${id}/personnage/${personnageId}/type`, { estJoueur });
  }

  apercuFiche(fiche: FichePersonnage) {
    return this.httpClient.post<FichePersonnage>(`${this.baseUrl}/aventure/fiches/apercu`, fiche);
  }

  enregistrerFiche(id: string, personnageId: string, fiche: FichePersonnage) {
    return this.httpClient.put<void>(`${this.baseUrl}/aventure/${id}/personnage/${personnageId}/fiche`, fiche);
  }

  supprimerFiche(id: string, personnageId: string) {
    return this.httpClient.delete<void>(`${this.baseUrl}/aventure/${id}/personnage/${personnageId}/fiche`);
  }

  addScene(idAventure: string, scene: Scene) {
    const url = `${this.baseUrl}/aventure/${idAventure}/scene`;
    return this.traceExchange(
      'Ajout d’une scène',
      url,
      scene,
      this.httpClient.post(url, scene),
    );
  }

  updateScene(idAventure: string, scene: Scene) {
    return this.httpClient.put<void>(`${this.baseUrl}/aventure/${idAventure}/scene/${scene.id}`, scene);
  }

  private traceExchange<T>(
    operation: string,
    url: string,
    requestBody: unknown,
    request: Observable<T>,
  ): Observable<T> {
    console.info(`[AventureService] ${operation} — requête`, { url, body: requestBody });

    return request.pipe(
      tap({
        next: (response) =>
          console.info(`[AventureService] ${operation} — réponse`, { url, body: response }),
        error: (error: unknown) =>
          console.error(`[AventureService] ${operation} — erreur`, {
            url,
            requestBody,
            error,
          }),
      }),
    );
  }

}
