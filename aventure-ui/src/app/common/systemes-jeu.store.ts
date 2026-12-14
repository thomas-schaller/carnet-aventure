import { inject, Injectable, signal } from '@angular/core';
import { AventureService } from '../aventures/aventure.service';
import { DefinitionSysteme } from './systeme-jeu.model';
@Injectable({ providedIn: 'root' })
export class SystemesJeuStore {
  private api = inject(AventureService);
  definitions = signal<DefinitionSysteme[]>([]); erreur = signal(''); chargement = signal(false);
  private charge = false;
  charger(actualiser = false) {
    if (this.chargement() || (this.charge && !actualiser)) return;
    this.chargement.set(true); this.erreur.set(''); this.definitions.set([]);
    this.api.getSystemesJeu().subscribe({
      next: definitions => { this.definitions.set(definitions); this.chargement.set(false); this.charge = true; },
      error: () => { this.chargement.set(false); this.charge = false; this.erreur.set('Impossible de charger les systèmes. Vérifiez la connexion au gestionnaire de personnages.'); },
    });
  }
}
