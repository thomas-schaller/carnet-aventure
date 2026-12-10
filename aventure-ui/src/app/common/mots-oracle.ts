import { Component, effect, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChoixTablesMots } from './journal.model';
import { GenerateurMotsStore } from './generateur-mots.store';

@Component({
  selector: 'app-mots-oracle',
  imports: [FormsModule],
  template: `
    <div class="flex flex-col gap-3 rounded-xl border border-emerald-900/60 p-4" aria-label="Mots de l’oracle">
      <p class="font-semibold">Inspiration de l’oracle</p>
      <label class="text-sm">URL du générateur de mots
        <input type="url" class="mt-1 block w-full rounded-lg border border-emerald-800 bg-emerald-950 p-2 text-emerald-50"
          placeholder="http://localhost:8080" [ngModel]="configuration.urlSaisie()" (ngModelChange)="configuration.urlSaisie.set($event)"
          [disabled]="disabled() || configuration.chargement()" [ngModelOptions]="{standalone: true}">
      </label>
      <p class="text-xs text-emerald-100/65">Adresse du service, commune à toutes les aventures et conservée après redémarrage.</p>
      <div><button type="button" class="rounded-lg border border-emerald-700 px-4 py-2 text-emerald-100 disabled:opacity-45"
        [disabled]="disabled() || configuration.chargement() || !configuration.urlSaisie().trim()" (click)="configuration.tester()">
        {{ configuration.chargement() ? 'Connexion en cours…' : 'Enregistrer et tester la connexion / charger les tables' }}
      </button></div>
      @if (configuration.chargement()) { <p role="status">Vérification du générateur…</p> }
      @else if (configuration.erreur()) { <p role="alert">{{ configuration.erreur() }}</p> }
      @else if (configuration.etat(); as etat) {
        @if (configuration.urlSaisie().trim() !== etat.url) { <p role="status">Adresse modifiée : testez la connexion pour charger ses tables.</p> }
        @else { <p [attr.role]="etat.disponible ? 'status' : 'alert'">{{ etat.message }}</p> }
      }
      <div class="flex flex-wrap items-end gap-3">
        <label class="text-sm">Table du premier mot
          <select class="mt-1 block rounded-lg border border-emerald-800 bg-emerald-950 p-2 text-emerald-50"
            [(ngModel)]="table1" [disabled]="disabled() || !configuration.peutGenerer()" [ngModelOptions]="{standalone: true}">
            @for (table of configuration.tables(); track table) { <option [value]="table">{{ table }}</option> }
          </select>
        </label>
        <label class="text-sm">Table du second mot
          <select class="mt-1 block rounded-lg border border-emerald-800 bg-emerald-950 p-2 text-emerald-50"
            [(ngModel)]="table2" [disabled]="disabled() || !configuration.peutGenerer()" [ngModelOptions]="{standalone: true}">
            @for (table of configuration.tables(); track table) { <option [value]="table">{{ table }}</option> }
          </select>
        </label>
        <button type="button" class="rounded-lg border border-emerald-700 px-4 py-2 text-emerald-100 disabled:opacity-45"
          [disabled]="disabled() || !configuration.peutGenerer() || !table1 || !table2" (click)="generer.emit({tableMots: table1, secondeTableMots: table2})">Générer deux mots</button>
      </div>
      @if (mots()) { <p role="status" class="whitespace-pre-wrap break-words text-emerald-200">{{ mots() }}</p> }
    </div>
  `,
})
export class MotsOracle {
  readonly configuration = inject(GenerateurMotsStore);
  disabled = input(false);
  mots = input('');
  generer = output<ChoixTablesMots>();
  table1 = ''; table2 = '';
  constructor() {
    this.configuration.charger();
    effect(() => {
      const tables = this.configuration.tables();
      if (!tables.includes(this.table1)) this.table1 = tables[0] ?? '';
      if (!tables.includes(this.table2)) this.table2 = tables[1] ?? tables[0] ?? '';
    });
  }
}
