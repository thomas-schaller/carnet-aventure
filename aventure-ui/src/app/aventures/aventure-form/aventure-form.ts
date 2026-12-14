import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { AventureStore } from '../aventure.store';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { signal } from '@angular/core';
import { SystemesJeuStore } from '../../common/systemes-jeu.store';
import { SystemeJeu } from '../../common/systeme-jeu.model';

@Component({
  selector: 'app-aventure-form',
  imports: [ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatSelectModule],
  templateUrl: './aventure-form.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './aventure-form.scss',
})
export class AventureForm {
  systemes = inject(SystemesJeuStore);
  erreur = signal('');
  constructor() { this.systemes.charger(); }
  titre = new FormControl('');
  systemeJeu = new FormControl<SystemeJeu | null>(null);
  private store = inject(AventureStore);

  submit() {
    
    if (!this.titre.value || !this.systemeJeu.value || !this.systemes.definitions().some(s => s.id === this.systemeJeu.value)) {
      console.warn("[AventureForm] Création ignorée : le titre et le système de jeu sont obligatoires");
      return;
    }

    console.info("[AventureForm] Soumission du formulaire", { titre: this.titre.value });
    this.store.createAventure(this.titre.value, this.systemeJeu.value).subscribe({
      next: (id) => {
        console.info("[AventureForm] Aventure créée", { id });
        this.titre.reset();
      },
      error: () => this.erreur.set('Impossible de créer l’aventure. Vérifiez la connexion au gestionnaire.'),
    });
  }
}
