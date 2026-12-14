import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GenerateurMotsStore } from '../common/generateur-mots.store';

@Component({
  selector: 'app-configuration-mots',
  imports: [FormsModule],
  template: `
    <section class="flex flex-col gap-3 rounded-xl border border-theme bg-surface p-5" aria-labelledby="configuration-mots-titre">
      <h3 id="configuration-mots-titre" class="text-xl">Générateur de mots</h3>
      <label class="text-sm">URL du générateur de mots
        <input type="url" class="mt-1 block w-full rounded-lg border border-theme bg-surface p-2 text-on-surface"
          placeholder="http://localhost:8080" [ngModel]="configuration.urlSaisie()" (ngModelChange)="configuration.urlSaisie.set($event)"
          [disabled]="configuration.chargement()" [ngModelOptions]="{standalone: true}">
      </label>
      <p class="text-sm">Adresse commune à toutes les aventures, conservée après redémarrage.</p>
      <div><button type="button" class="rounded-lg border border-theme px-4 py-2 disabled:opacity-45"
        [disabled]="configuration.chargement() || !configuration.urlSaisie().trim()" (click)="configuration.tester()">
        {{ configuration.chargement() ? 'Connexion en cours…' : 'Enregistrer et tester la connexion / charger les tables' }}
      </button></div>
      @if (configuration.chargement()) { <p role="status">Vérification du générateur…</p> }
      @else if (configuration.erreur()) { <p role="alert">{{ configuration.erreur() }}</p> }
      @else if (configuration.etat(); as etat) {
        @if (configuration.urlSaisie().trim() !== etat.url) { <p role="status">Adresse modifiée : enregistrez et testez la connexion pour appliquer le changement.</p> }
        @else { <p [attr.role]="etat.disponible ? 'status' : 'alert'">{{ etat.message }}</p> }
      }
    </section>
  `,
})
export class ConfigurationMots {
  readonly configuration = inject(GenerateurMotsStore);
  constructor() { this.configuration.charger(); }
}
