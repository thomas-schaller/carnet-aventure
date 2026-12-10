import { ThemePicker } from '../../theme/theme-picker';
import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { AventureStore } from '../../aventures/aventure.store';
import { Router } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { AventureService } from '../../aventures/aventure.service';
import { DefinitionSysteme, SystemeJeu } from '../../common/systeme-jeu.model';
@Component({
  selector: 'app-navbar',
  imports: [ThemePicker, MatButtonModule, ReactiveFormsModule, MatFormFieldModule, MatSelectModule],
  templateUrl: './navbar.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './navbar.scss',
})
export class Navbar {
  aventureStore = inject(AventureStore);
  router = inject(Router);
  private service = inject(AventureService);
  definitions = signal<DefinitionSysteme[]>([]);
  definition = computed(() => this.definitions().find(s => s.id === this.aventureStore.selectedAventure()?.systemeJeu));
  systeme = new FormControl<SystemeJeu | null>(null);
  saving = signal(false);
  error = signal('');

  constructor() {
    this.service.getSystemesJeu().subscribe({
      next: definitions => this.definitions.set(definitions),
      error: () => this.error.set('Impossible de charger les systèmes de jeu.'),
    });
  }

  choisirSysteme() {
    const aventure = this.aventureStore.selectedAventure();
    if (!aventure || !this.systeme.value || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.service.modifierSysteme(aventure.id, this.systeme.value).subscribe({
      next: () => {
        this.saving.set(false);
        this.systeme.reset();
        this.aventureStore.loadAll();
      },
      error: () => {
        this.saving.set(false);
        this.error.set('Impossible d’enregistrer le système de jeu.');
      },
    });
  }

  reset() {
    this.aventureStore.resetSelected();
    this.router.navigate(['/']);
  }
}
