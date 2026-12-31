import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Univers } from '../common/univers.model';
import { UniversService } from './univers.service';
import { AventureStore } from '../aventures/aventure.store';

@Component({
  selector: 'app-univers-page',
  imports: [RouterLink, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './univers-page.html',
})
export class UniversPage {
  private readonly service = inject(UniversService);
  readonly univers = signal<Univers[]>([]);
  readonly erreur = signal('');
  readonly chargement = signal(false);
  readonly sauvegarde = signal(false);
  readonly edition = signal<string | null>(null);
  readonly nom = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(255)] });
  readonly description = new FormControl('', { nonNullable: true, validators: [Validators.maxLength(10000)] });

  constructor() {
    inject(AventureStore).resetSelected();
    this.charger();
  }

  charger() {
    this.chargement.set(true);
    this.erreur.set('');
    this.service.lister().subscribe({
      next: univers => { this.univers.set(univers); this.chargement.set(false); },
      error: () => { this.erreur.set('Impossible de charger les univers.'); this.chargement.set(false); },
    });
  }

  editer(univers: Univers) {
    this.edition.set(univers.id);
    this.nom.setValue(univers.nom);
    this.description.setValue(univers.description);
  }

  annuler() {
    this.edition.set(null);
    this.nom.reset();
    this.description.reset();
  }

  enregistrer() {
    if (this.nom.invalid || !this.nom.value.trim() || this.description.invalid || this.sauvegarde()) return;
    this.sauvegarde.set(true);
    this.erreur.set('');
    const id = this.edition();
    const demande = id
      ? this.service.modifier(id, this.nom.value, this.description.value)
      : this.service.creer(this.nom.value, this.description.value);
    demande.subscribe({
      next: () => { this.annuler(); this.sauvegarde.set(false); this.charger(); },
      error: () => { this.erreur.set('Impossible d’enregistrer l’univers.'); this.sauvegarde.set(false); },
    });
  }

  archiver(univers: Univers) {
    if (this.sauvegarde()) return;
    this.sauvegarde.set(true);
    this.erreur.set('');
    this.service.archiver(univers.id, !univers.archive).subscribe({
      next: () => { this.sauvegarde.set(false); this.charger(); },
      error: () => { this.erreur.set('Impossible de modifier l’archivage.'); this.sauvegarde.set(false); },
    });
  }
}
