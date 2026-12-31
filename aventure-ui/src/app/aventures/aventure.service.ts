import type { CatalogueTestsPersonnage, DemandeTestPersonnage, PreparationTestPersonnage } from '@thomas-schaller/personnage-core';
import { API_BASE_URL } from '../common/api-base-url';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { SaisieCommunaute } from '../common/communaute.model';
import { Aventure } from '../common/aventure.model';
import { Objectif } from '../common/objectif.model';
import { MaitriseScene, Scene } from '../common/scene.model';
import { CommandeJournal, VueJournal } from '../common/journal.model';
import { CadrageImage, Personnage } from '../common/personnage.model';
import { SystemeJeu, DefinitionSysteme } from '../common/systeme-jeu.model';
import { Observable, tap } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AventureService {
  private baseUrl = inject(API_BASE_URL)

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

  createAventure(titre: string, systemeJeu: SystemeJeu, universId?: string) {
    const url = `${this.baseUrl}/aventure/creer`;
    const body = { titre, systemeJeu, ...(universId ? { universId } : {}) };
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
    return this.httpClient.post<void>(`${this.baseUrl}/aventure/${idAventure}/objectif`, { description });
  }

  modifierPonderationIntrigue(idAventure: string, intrigueId: string, ponderation: number) {
    return this.httpClient.put<void>(`${this.baseUrl}/aventure/${idAventure}/objectif/${intrigueId}/ponderation`, { ponderation });
  }

  modifierPonderationPersonnage(idAventure: string, personnageId: string, ponderation: number) {
    return this.httpClient.put<void>(`${this.baseUrl}/aventure/${idAventure}/personnage/${personnageId}/ponderation`, { ponderation });
  }

  modifierObjectif(idAventure: string, objectif: Objectif) {
    return this.httpClient.put<void>(`${this.baseUrl}/aventure/${idAventure}/objectif/${objectif.id}`,
      { description: objectif.description, statut: objectif.statut });
  }

  addCommunaute(idAventure: string, communaute: SaisieCommunaute) {
    return this.httpClient.post<void>(`${this.baseUrl}/aventure/${idAventure}/communaute`, communaute);
  }

  modifierCommunaute(idAventure: string, communauteId: string, communaute: SaisieCommunaute) {
    return this.httpClient.put<void>(`${this.baseUrl}/aventure/${idAventure}/communaute/${communauteId}`, communaute);
  }

  modifierImageCommunaute(idAventure: string, communauteId: string, image: string | null, imageCadrage?: CadrageImage) {
    return this.httpClient.put<void>(`${this.baseUrl}/aventure/${idAventure}/communaute/${communauteId}/image`,
      { image, ...(imageCadrage ? { imageCadrage } : {}) });
  }

  modifierPonderationCommunaute(idAventure: string, communauteId: string, ponderation: number) {
    return this.httpClient.put<void>(`${this.baseUrl}/aventure/${idAventure}/communaute/${communauteId}/ponderation`, { ponderation });
  }

  creerInconnu(idAventure: string, description: string) {
    return this.httpClient.post<string>(`${this.baseUrl}/aventure/${idAventure}/personnage`,
      { name: 'Inconnu', description, historique: '', inventaire: [], estJoueur: false });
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

  modifierNomPersonnage(id: string, personnageId: string, texte: string) {
    return this.httpClient.put<void>(`${this.baseUrl}/aventure/${id}/personnage/${personnageId}/nom`, { texte });
  }
  modifierCouleurPersonnage(id: string, personnageId: string, texte: string) {
    return this.httpClient.put<void>(`${this.baseUrl}/aventure/${id}/personnage/${personnageId}/couleur`, { texte });
  }
  modifierDescriptionPersonnage(id: string, personnageId: string, texte: string) {
    return this.httpClient.put<void>(`${this.baseUrl}/aventure/${id}/personnage/${personnageId}/description`, { texte });
  }
  ajouterHistoriquePersonnage(id: string, personnageId: string, texte: string) {
    return this.httpClient.post<void>(`${this.baseUrl}/aventure/${id}/personnage/${personnageId}/historique`, { texte });
  }
  ajouterInventairePersonnage(id: string, personnageId: string, texte: string) {
    return this.httpClient.post<void>(`${this.baseUrl}/aventure/${id}/personnage/${personnageId}/inventaire`, { texte });
  }

  getJournal(id: string) {
    return this.httpClient.get<VueJournal>(`${this.baseUrl}/aventure/${id}/journal`);
  }

  catalogueTests(id: string, personnageId: string) {
    return this.httpClient.get<CatalogueTestsPersonnage>(`${this.baseUrl}/aventure/${id}/journal/personnages/${personnageId}/tests`);
  }

  preparerTest(id: string, personnageId: string, demande: DemandeTestPersonnage) {
    return this.httpClient.post<PreparationTestPersonnage>(`${this.baseUrl}/aventure/${id}/journal/personnages/${personnageId}/tests/prepare`, demande);
  }

  ajouterJournal(id: string, commande: CommandeJournal) {
    return this.httpClient.post<VueJournal>(`${this.baseUrl}/aventure/${id}/journal`, commande);
  }

  enregistrerDes(id: string, jet: {
    id: string; numeroScene: number; faces: number; valeurs: readonly number[]; modificateur: number; total: number;
  }) {
    return this.httpClient.post<VueJournal>(`${this.baseUrl}/aventure/${id}/journal/des`, jet);
  }

  creerSceneJournal(id: string, scene: { id: string; numeroScene: number; titre: string; description: string; maitrise: MaitriseScene; passages?: import('../common/passage-narratif.model').PassageNarratif[] }) {
    return this.httpClient.post<VueJournal>(`${this.baseUrl}/aventure/${id}/journal/scene`, scene);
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

