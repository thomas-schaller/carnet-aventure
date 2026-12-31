import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { AventureStore } from '../aventures/aventure.store';
import { Univers } from '../common/univers.model';
import { UniversService } from './univers.service';

@Component({
  selector: 'app-association-univers',
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatSelectModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './association-univers.html',
})
export class AssociationUnivers {
  private readonly store = inject(AventureStore);
  private readonly service = inject(UniversService);
  private readonly route = inject(ActivatedRoute);
  readonly aventure = this.store.selectedAventure;
  readonly univers = signal<Univers[]>([]);
  readonly courant = computed(() => this.univers().find(u => u.id === this.aventure()?.universId));
  readonly choix = new FormControl<string | null>(null);
  readonly erreur = signal('');
  readonly sauvegarde = signal(false);
  readonly charge = signal(false);

  constructor() {
    this.store.select(this.route.snapshot.params['id']);
    effect(() => this.choix.setValue(this.aventure()?.universId ?? null));
    this.charger();
  }

  charger() {
    this.charge.set(false);
    this.erreur.set('');
    this.service.lister().subscribe({
      next: univers => { this.univers.set(univers); this.charge.set(true); },
      error: () => this.erreur.set('Impossible de charger les univers.'),
    });
  }

  enregistrer() {
    const aventure = this.aventure();
    if (!aventure || !this.charge() || this.sauvegarde()) return;
    this.sauvegarde.set(true);
    this.erreur.set('');
    this.service.associer(aventure.id, this.choix.value).subscribe({
      next: () => { this.store.loadAll(); this.sauvegarde.set(false); },
      error: () => { this.erreur.set('Impossible d’associer l’univers.'); this.sauvegarde.set(false); },
    });
  }
}
