import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Schema, libelleChamp } from './gestion-personnage-api';

/** Formulaire récursif décrit par le gestionnaire : les contraintes de jeu restent côté service. */
@Component({
  selector: 'app-champ-fiche', imports: [FormsModule],
  styles: [`:host { display: block; } input, select, textarea { width: 100%; padding: .5rem; border: 1px solid var(--mat-sys-outline); border-radius: .4rem; } fieldset { padding: .75rem; margin-block: .5rem; } label { display: block; margin-block: .5rem; }`],
  template: `@if (type() === 'object') {
      <fieldset [disabled]="disabled()"><legend>{{ label() }}</legend>
        @for (champ of champs(); track champ.nom) {
          <app-champ-fiche [schema]="champ.schema" [label]="libelle(champ.nom) + (schema().required?.includes(champ.nom) ? ' *' : '')"
            [value]="objet()[champ.nom]" [disabled]="disabled()" (valueChange)="changer(champ.nom, $event)" />
        }
        @if (carteLibre()) {
          @for (nom of cles(); track nom) {
            <app-champ-fiche [schema]="valeurCarte()" [label]="libelle(nom)" [value]="objet()[nom]"
              [disabled]="disabled()" (valueChange)="changer(nom, $event)" />
            <button type="button" (click)="retirerCle(nom)" [disabled]="disabled()">Retirer {{ libelle(nom) }}</button>
          }
          <label>Nouvelle entrée <input #cle [disabled]="disabled()" /></label>
          <button type="button" (click)="ajouterCle(cle.value); cle.value = ''" [disabled]="disabled()">Ajouter une entrée</button>
        }
      </fieldset>
    } @else if (type() === 'array') {
      <fieldset [disabled]="disabled()"><legend>{{ label() }}</legend>
        @for (element of liste(); track $index; let i = $index) {
          <app-champ-fiche [schema]="schema().items ?? {}" [label]="label() + ' ' + (i + 1)" [value]="element"
            [disabled]="disabled()" (valueChange)="changerElement(i, $event)" />
          <button type="button" (click)="retirer(i)" [disabled]="disabled()">Retirer</button>
        }
        <button type="button" (click)="ajouter()" [disabled]="disabled()">Ajouter {{ label() }}</button>
      </fieldset>
    } @else if (schema().enum; as choix) {
      <label>{{ label() }}<select [ngModel]="value()" (ngModelChange)="valueChange.emit($event)" [disabled]="disabled()" [ngModelOptions]="{standalone: true}">
        <option [ngValue]="undefined">Choisir…</option>
        @for (option of choix; track $index) { <option [ngValue]="option">{{ option === null ? 'Effacer' : (schema()['x-labels']?.['' + option] ?? libelle('' + option)) }}</option> }
      </select></label>
    } @else if (type() === 'boolean') {
      <label><input type="checkbox" [ngModel]="value() ?? false" (ngModelChange)="valueChange.emit($event)" [disabled]="disabled()" [ngModelOptions]="{standalone: true}" /> {{ label() }}</label>
    } @else if (type() === 'integer' || type() === 'number') {
      <label>{{ label() }}<input type="number" [step]="type() === 'integer' ? 1 : 'any'" [min]="schema().minimum ?? null"
        [ngModel]="value()" (ngModelChange)="valueChange.emit($event)" [disabled]="disabled()" [ngModelOptions]="{standalone: true}" /></label>
    } @else {
      <label>{{ label() }}<textarea rows="2" [ngModel]="value() ?? ''" (ngModelChange)="valueChange.emit($event)" [disabled]="disabled()" [ngModelOptions]="{standalone: true}"></textarea></label>
    }`,
})
export class ChampFiche {
  schema = input.required<Schema>(); label = input(''); value = input<unknown>(); disabled = input(false);
  valueChange = output<unknown>(); libelle = libelleChamp;
  type = computed(() => { const type = this.schema().type; return Array.isArray(type) ? type.find(t => t !== 'null') : type; });
  objet = computed(() => this.value() && typeof this.value() === 'object' && !Array.isArray(this.value()) ? this.value() as Record<string, unknown> : {});
  liste = computed(() => Array.isArray(this.value()) ? this.value() as unknown[] : []);
  champs = computed(() => {
    const s = this.schema();
    if (s.properties) return Object.entries(s.properties).filter(([nom]) => nom !== 'version' && nom !== 'system').map(([nom, schema]) => ({ nom, schema }));
    return (s.propertyNames?.enum ?? []).map(nom => ({ nom: '' + nom, schema: this.valeurCarte() }));
  });
  valeurCarte = computed<Schema>(() => typeof this.schema().additionalProperties === 'object' ? this.schema().additionalProperties as Schema : {});
  carteLibre = computed(() => !this.schema().properties && !this.schema().propertyNames?.enum);
  cles = computed(() => Object.keys(this.objet()));
  changer(nom: string, valeur: unknown) { this.valueChange.emit({ ...this.objet(), [nom]: valeur }); }
  retirerCle(nom: string) { const copie = { ...this.objet() }; delete copie[nom]; this.valueChange.emit(copie); }
  ajouterCle(nom: string) { if (nom.trim() && !['__proto__', 'constructor', 'prototype'].includes(nom)) this.changer(nom.trim(), this.initial(this.valeurCarte())); }
  changerElement(index: number, valeur: unknown) { this.valueChange.emit(this.liste().map((v, i) => i === index ? valeur : v)); }
  ajouter() { this.valueChange.emit([...this.liste(), this.initial(this.schema().items ?? {})]); }
  retirer(index: number) { this.valueChange.emit(this.liste().filter((_, i) => i !== index)); }
  private initial(schema: Schema): unknown { return schema.type === 'object' ? {} : schema.type === 'array' ? [] : schema.type === 'boolean' ? false : schema.type === 'integer' || schema.type === 'number' ? 0 : ''; }
}
