import { Component, effect, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ChoixTablesMots } from './journal.model';
import { GenerateurMotsStore } from './generateur-mots.store';

@Component({
  selector: 'app-mots-oracle',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="flex flex-col gap-3 rounded-xl border border-theme p-4" aria-label="Mots de l’oracle">
      <p class="font-semibold">Inspiration de l’oracle</p>
      @if (configuration.chargement()) { <p role="status">Chargement des tables…</p> }
      @else if (configuration.erreur()) { <p role="alert">{{ configuration.erreur() }}</p> }
      @else if (configuration.etat(); as etat) {
        @if (!etat.disponible || !etat.tables.length) {
          <p [attr.role]="etat.disponible ? 'status' : 'alert'">{{ etat.message }}</p>
        }
      }
      @if (!configuration.chargement() && !configuration.peutGenerer()) {
        <a routerLink="/configuration" class="text-sm underline">Configurer le générateur de mots</a>
      }
      <div class="flex flex-wrap items-end gap-3">
        <label class="text-sm">Table du premier mot
          <select class="mt-1 block rounded-lg border border-theme bg-surface p-2 text-on-surface"
            [(ngModel)]="table1" [disabled]="disabled() || !configuration.peutGenerer()" [ngModelOptions]="{standalone: true}">
            @for (table of configuration.tables(); track table) { <option [value]="table">{{ table }}</option> }
          </select>
        </label>
        <label class="text-sm">Table du second mot
          <select class="mt-1 block rounded-lg border border-theme bg-surface p-2 text-on-surface"
            [(ngModel)]="table2" [disabled]="disabled() || !configuration.peutGenerer()" [ngModelOptions]="{standalone: true}">
            @for (table of configuration.tables(); track table) { <option [value]="table">{{ table }}</option> }
          </select>
        </label>
        <button type="button" class="rounded-lg border border-theme px-4 py-2 text-muted disabled:opacity-45"
          [disabled]="disabled() || !configuration.peutGenerer() || !table1 || !table2" (click)="generer.emit({tableMots: table1, secondeTableMots: table2})">Générer deux mots</button>
      </div>
      @if (mots()) { <p role="status" class="whitespace-pre-wrap break-words text-primary">{{ mots() }}</p> }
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
