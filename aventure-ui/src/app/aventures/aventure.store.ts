import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { AventureService } from './aventure.service';
import { Aventure } from '../common/aventure.model';
import { Scene } from '../common/scene.model';
import { Personnage } from '../common/personnage.model';
import { SystemeJeu } from '../common/systeme-jeu.model';
import { tap, throwError, switchMap, map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AventureStore {

    
  // STATE
  private _aventures = signal<Aventure[]>([]);
  private _loading = signal(false);
  private _selectedId = signal<string | null>(null);

  // SELECTORS (computed)
  aventures = computed(() => this._aventures());
  loading = computed(() => this._loading());

  selectedAventure = computed(() =>
    this._aventures().find(a => a.id === this._selectedId())
  );
  
constructor(private service: AventureService) {
  effect(() => {
    this.loadAll();
  });
}

  // ACTIONS

  loadAll() {
    this._loading.set(true);

    this.service.getAventures().subscribe({
      next: (data) => {
        this._aventures.set(data);
        this._loading.set(false);
        const selectedAventure = data.find((aventure) => aventure.id === this._selectedId());
        console.info('[AventureStore] Liste des aventures mise à jour', {
          nombre: data.length,
          selectedId: this._selectedId(),
          selectedFound: Boolean(selectedAventure),
          nombreScenesSelectionnee: selectedAventure?.scenes?.length ?? 0,
          titresScenesSelectionnee: selectedAventure?.scenes?.map((scene) => scene.titre) ?? [],
        });
      },
      error: (error) => {
        this._loading.set(false);
        console.error('[AventureStore] Échec du chargement des aventures', error);
      }
    });
  }

  integrerPersonnage(aventureId: string, personnage: Personnage) {
    this._aventures.update(aventures => aventures.map(a => a.id === aventureId
      ? { ...a, personnages: [...(a.personnages ?? []).filter(p => p.id !== personnage.id), personnage] } : a));
  }

  resetSelected() {
    this._selectedId.set(null);
  }

  select(id: string) {
    this._selectedId.set(id);
  }

  createAventure(titre: string, systemeJeu: SystemeJeu, universId?: string) {
    return (universId ? this.service.createAventure(titre, systemeJeu, universId) : this.service.createAventure(titre, systemeJeu)).pipe(
      tap((id) => {
        console.info('[AventureStore] Identifiant reçu pour la nouvelle aventure', { id });
        this.select(id);
        this.loadAll();
      }),
    );
  }

  deleteAventure(id: string) {
    this.service.deleteAventure(id).subscribe({
      next: () => {
        console.info('[AventureStore] Aventure supprimée avec succès', { id });
        if (this._selectedId() === id) {
          this.resetSelected();
        }
        this.loadAll();
      },
      error: (error) => {
        console.error('[AventureStore] Échec de la suppression de l’aventure', { id, error });
      }
    });
  }

  addScene(scene: Scene) {
    const aventureId = this._selectedId();
    if (!aventureId) {
      return throwError(() => new Error('Aucune aventure sélectionnée'));
    }
    return this.service.addScene(aventureId, scene).pipe(
      switchMap(() => this.service.getAventures()),
      tap(aventures => this._aventures.set(aventures)),
      map(() => undefined),
    );
  }

  updateScene(scene: Scene) {
    const aventureId = this._selectedId();
    if (!aventureId || !scene.id) {
      return throwError(() => new Error('Aventure ou scène non sélectionnée'));
    }
    return this.service.updateScene(aventureId, scene).pipe(
      tap(() => this._aventures.update(aventures => aventures.map(aventure =>
        aventure.id === aventureId
          ? { ...aventure, scenes: (aventure.scenes ?? []).map(existing => existing.id === scene.id ? scene : existing) }
          : aventure
      ))),
    );
  }

  addPersonnage(personnage: Personnage) {
     if (!this._selectedId()) return;
    this.service.addPersonnage(this._selectedId()!, personnage).subscribe(() => {
      this.loadAll();
    });
  }

  addObjectif(description: string) {
    if (!this._selectedId()) return;
    this.service.addObjectif(this._selectedId()!, description).subscribe(() => {
      this.loadAll();
    });
  }
}
