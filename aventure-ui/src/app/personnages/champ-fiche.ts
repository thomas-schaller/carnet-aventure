import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { erreursChoix } from './validation-creation';
import { Schema, libelleChamp } from './gestion-personnage-api';

/** Formulaire récursif décrit par le gestionnaire : les contraintes de jeu restent côté service. */
@Component({
  selector: 'app-champ-fiche', imports: [FormsModule],
  styles: [`:host { display: block; } input, select, textarea { width: 100%; padding: .5rem; border: 1px solid var(--mat-sys-outline); border-radius: .4rem; } fieldset { padding: .75rem; margin-block: .5rem; } label { display: block; margin-block: .5rem; } input[type=checkbox] { width: auto; } .choix-case { display: flex; align-items: center; gap: .5rem; border: 1px solid var(--mat-sys-outline-variant); border-radius: .5rem; padding: .5rem; } .choix-selectionne { background: var(--mat-sys-secondary-container); border-color: var(--mat-sys-primary); }`],
  template: `@if (schema().description) { <p class="mb-2 text-sm text-muted">{{ schema().description }}</p> }
    @if (schema()['x-roll-values']) {
      <fieldset [disabled]="disabled()"><legend>{{ label() }}</legend>
        @for (champ of champs(); track champ.nom) {
          <label>{{ libelle(champ.nom) }}
            <select [ngModel]="affectationsTirages()[champ.nom]" (ngModelChange)="affecterTirage(champ.nom, $event)" [disabled]="disabled()"
              [attr.aria-invalid]="affectationsTirages()[champ.nom] === undefined ? true : null" [ngModelOptions]="{standalone: true}">
              <option [ngValue]="undefined">Choisir…</option>
              @for (tirage of tiragesDisponibles(champ.nom); track tirage.index) {
                <option [ngValue]="tirage.index">{{ tirage.valeur }} — tirage {{ tirage.index + 1 }}</option>
              }
            </select>
          </label>
        }
      </fieldset>
    } @else if (type() === 'object' && compact() && champs().length === 1 && !carteLibre()) {
      @for (champ of champs(); track champ.nom) {
        <app-champ-fiche [schema]="champ.schema" [compact]="true" [obligatoire]="schema().required?.includes(champ.nom) ?? false" [labels]="labels()" [label]="champ.schema.title ?? libelle(champ.nom)"
          [value]="objet()[champ.nom]" [disabled]="disabled()" (valueChange)="changer(champ.nom, $event)" />
      }
    } @else if (type() === 'object') {
      <fieldset [attr.aria-describedby]="erreursLocales().length ? erreurId : null" [disabled]="disabled()"><legend>{{ label() }}</legend>
        @for (champ of champs(); track champ.nom) {
          <app-champ-fiche [schema]="champ.schema" [compact]="compact()" [obligatoire]="schema().required?.includes(champ.nom) ?? false" [labels]="labels()" [label]="(champ.schema.title ?? libelle(champ.nom)) + (schema().required?.includes(champ.nom) ? ' *' : '')"
            [value]="objet()[champ.nom]" [disabled]="disabled()" (valueChange)="changer(champ.nom, $event)" />
        }
        @if (carteLibre()) {
          @for (nom of cles(); track nom) {
            <app-champ-fiche [schema]="valeurCarte()" [compact]="compact()" [labels]="labels()" [label]="libelle(nom)" [value]="objet()[nom]"
              [disabled]="disabled()" (valueChange)="changer(nom, $event)" />
            <button type="button" (click)="retirerCle(nom)" [disabled]="disabled()">Retirer {{ libelle(nom) }}</button>
          }
          <label>Nouvelle entrée <input #cle [disabled]="disabled()" /></label>
          <button type="button" (click)="ajouterCle(cle.value); cle.value = ''" [disabled]="disabled()">Ajouter une entrée</button>
        }
      </fieldset>
    } @else if (type() === 'array' && schema()['x-choice-list']) {
      <fieldset [attr.aria-describedby]="erreursLocales().length ? erreurId : null" [disabled]="disabled()"><legend>{{ label() }}</legend>
        <p role="status" class="mb-2 text-sm">{{ liste().length }} sélectionné(s) sur {{ schema().maxItems }}</p>
        @if (choixIndisponibles().length) {
          <div class="mb-2" style="color: var(--mat-sys-error)">
            <p>Ces choix ne sont plus proposés pour votre personnage. Décochez-les pour les remplacer :</p>
            @for (option of choixIndisponibles(); track $index) {
              <label class="choix-case"><input type="checkbox" [checked]="true" [disabled]="disabled()" (change)="basculer(option)" />{{ libelle('' + option) }}</label>
            }
          </div>
        }
        <div class="grid gap-2 sm:grid-cols-2">
          @for (option of schema().items?.enum ?? []; track $index) {
            <label class="choix-case" [class.choix-selectionne]="liste().includes(option)">
              <input type="checkbox" [checked]="liste().includes(option)"
                [disabled]="disabled() || (!liste().includes(option) && liste().length >= (schema().maxItems ?? Infinity))"
                (change)="basculer(option)" />
              {{ schema().items?.['x-labels']?.['' + option] ?? libelle('' + option) }}
            </label>
          }
        </div>
      </fieldset>
    } @else if (type() === 'array' && schema()['x-single-item']) {
      <app-champ-fiche [schema]="schema().items ?? {}" [compact]="compact()" [labels]="labels()" [label]="label()" [value]="liste()[0] ?? {}"
        [disabled]="disabled()" (valueChange)="changerPremier($event)" />
    } @else if (type() === 'array') {
      <fieldset [attr.aria-describedby]="erreursLocales().length ? erreurId : null" [disabled]="disabled()"><legend>{{ label() }}</legend>
        @for (element of liste(); track $index; let i = $index) {
          <app-champ-fiche [schema]="schema().prefixItems?.[i] ?? schema().items ?? {}" [compact]="compact()" [labels]="labels()" [obligatoire]="true" [label]="schema().prefixItems?.[i]?.title ?? (label() + ' ' + (i + 1))" [value]="element"
            [disabled]="disabled()" (valueChange)="changerElement(i, $event)" />
          <button type="button" (click)="retirer(i)" [disabled]="disabled() || i < (schema()['x-fixed-items'] ?? 0)">Retirer</button>
        }
        <button type="button" (click)="ajouter()" [disabled]="disabled() || liste().length >= (schema().maxItems ?? Infinity)">Ajouter {{ label() }}</button>
      </fieldset>
    } @else if (schema()['x-choice-cards']) {
      <fieldset [attr.aria-describedby]="erreursLocales().length ? erreurId : null" [disabled]="disabled()"><legend>{{ label() }}</legend>
        <div role="group" [attr.aria-label]="label()" class="grid gap-2 sm:grid-cols-2">
          @for (option of schema().enum ?? []; track $index) {
            <button type="button" class="rounded-lg border border-theme p-3 text-left" [class.choix-selectionne]="value() === option"
              [attr.aria-pressed]="value() === option" [disabled]="disabled()" (click)="valueChange.emit(option)">{{ schema()['x-labels']?.['' + option] ?? libelle('' + option) }}</button>
          } @empty { <p>Aucun profil disponible. Choisissez d’abord une culture.</p> }
        </div>
      </fieldset>
    } @else if (schema().enum; as choix) {
      <label>{{ label() }}<select [attr.aria-invalid]="erreursLocales().length ? true : null" [attr.aria-describedby]="erreursLocales().length ? erreurId : null" [ngModel]="value() === undefined ? schema().default : value()" (ngModelChange)="valueChange.emit($event)" [disabled]="disabled() || !choix.length" [ngModelOptions]="{standalone: true}">
        <option [ngValue]="undefined">Choisir…</option>
        @for (option of choix; track $index) { <option [ngValue]="option">{{ option === null ? (schema()['x-labels']?.['null'] ?? 'Aucun') : (schema()['x-labels']?.['' + option] ?? libelle('' + option)) }}</option> }
      </select>@if (!choix.length) { <span class="text-sm text-muted">Aucun choix disponible pour ce personnage.</span> }</label>
    } @else if (type() === 'boolean') {
      <label><input type="checkbox" [ngModel]="value() ?? false" (ngModelChange)="valueChange.emit($event)" [disabled]="disabled()" [ngModelOptions]="{standalone: true}" /> {{ label() }}</label>
    } @else if (type() === 'integer' || type() === 'number') {
      <label>{{ label() }}<input [attr.aria-invalid]="erreursLocales().length ? true : null" [attr.aria-describedby]="erreursLocales().length ? erreurId : null" type="number" [step]="type() === 'integer' ? 1 : 'any'" [min]="schema().minimum ?? null"
        [ngModel]="value() === undefined ? schema().default : value()" (ngModelChange)="valueChange.emit($event)" [disabled]="disabled()" [ngModelOptions]="{standalone: true}" /></label>
    } @else if (schema()['x-free-text']) {
      <label>{{ label() }}<textarea rows="2" [ngModel]="value() ?? ''" (ngModelChange)="valueChange.emit($event)" [disabled]="disabled()" [ngModelOptions]="{standalone: true}"></textarea></label>
    } @else { <p role="status">Les choix pour « {{ label() }} » ne sont pas disponibles dans le catalogue du service.</p> }
    @if (erreursLocales().length) { <div [id]="erreurId" class="text-sm" style="color: var(--mat-sys-error)" aria-live="polite">
      @for (erreur of erreursLocales(); track $index) { <p>{{ erreur.message }}</p> }
    </div> }`,
})
export class ChampFiche {
  schema = input.required<Schema>(); label = input(''); value = input<unknown>(); disabled = input(false);
  readonly Infinity = Infinity;
  private static compteur = 0;
  readonly erreurId = `choix-erreur-${ChampFiche.compteur++}`;
  obligatoire = input(false);
  erreursLocales = computed(() => erreursChoix(this.schema(), this.value(), this.label(), this.labels(), this.obligatoire()).filter(e => !e.chemin));
  compact = input(false);
  labels = input<Record<string, string>>({});
  valueChange = output<unknown>();
  libelle = (nom: string) => this.labels()[nom] ?? libelleChamp(nom);
  type = computed(() => { const type = this.schema().type; return Array.isArray(type) ? type.find(t => t !== 'null') : type; });
  objet = computed(() => this.value() && typeof this.value() === 'object' && !Array.isArray(this.value()) ? this.value() as Record<string, unknown> : {});
  liste = computed(() => Array.isArray(this.value()) ? this.value() as unknown[] : []);
  private tiragesPreferes = signal<Record<string, number>>({});
  affectationsTirages = computed(() => {
    const valeurs = this.schema()['x-roll-values'] ?? [], scores = this.objet(), preferes = this.tiragesPreferes();
    const affectations: Record<string, number> = {}, utilises = new Set<number>();
    // Garder les numéros choisis même lorsque plusieurs tirages ont la même valeur.
    for (const [nom, index] of Object.entries(preferes)) {
      if (scores[nom] !== undefined && valeurs[index] === scores[nom] && !utilises.has(index)) {
        affectations[nom] = index; utilises.add(index);
      }
    }
    // Une fiche sauvegardée contient les scores : retrouver leurs occurrences disponibles.
    for (const { nom } of this.champs()) {
      if (affectations[nom] !== undefined || scores[nom] === undefined) continue;
      const index = valeurs.findIndex((v, i) => v === scores[nom] && !utilises.has(i));
      if (index >= 0) { affectations[nom] = index; utilises.add(index); }
    }
    return affectations;
  });
  tiragesDisponibles(nom: string) {
    const affectations = this.affectationsTirages(), utilises = new Set(Object.values(affectations));
    return (this.schema()['x-roll-values'] ?? []).map((valeur, index) => ({ valeur, index }))
      .filter(t => !utilises.has(t.index) || affectations[nom] === t.index);
  }
  affecterTirage(nom: string, index: number | undefined) {
    if (this.disabled()) return;
    const affectations = { ...this.affectationsTirages() }, scores = { ...this.objet() };
    if (index === undefined) { delete affectations[nom]; delete scores[nom]; }
    else {
      const tirage = this.tiragesDisponibles(nom).find(t => t.index === index);
      if (!tirage) return;
      affectations[nom] = index; scores[nom] = tirage.valeur;
    }
    this.tiragesPreferes.set(affectations);
    this.valueChange.emit(scores);
  }
  choixIndisponibles = computed(() => this.liste().filter(v => !(this.schema().items?.enum ?? []).includes(v as string)));
  champs = computed(() => {
    const s = this.schema();
    if (s.properties) return Object.entries(s.properties).filter(([nom, champ]) => nom !== 'version' && nom !== 'system' && !champ['x-hidden']).map(([nom, schema]) => ({ nom, schema }));
    return (s.propertyNames?.enum ?? []).map(nom => ({ nom: '' + nom, schema: this.valeurCarte() }));
  });
  valeurCarte = computed<Schema>(() => typeof this.schema().additionalProperties === 'object' ? this.schema().additionalProperties as Schema : {});
  carteLibre = computed(() => !!this.schema()['x-free-text'] && !this.schema().properties && !this.schema().propertyNames?.enum);
  cles = computed(() => Object.keys(this.objet()));
  changer(nom: string, valeur: unknown) { this.valueChange.emit({ ...this.objet(), [nom]: valeur }); }
  retirerCle(nom: string) { const copie = { ...this.objet() }; delete copie[nom]; this.valueChange.emit(copie); }
  ajouterCle(nom: string) { if (nom.trim() && !['__proto__', 'constructor', 'prototype'].includes(nom)) this.changer(nom.trim(), this.initial(this.valeurCarte())); }
  basculer(option: unknown) {
    if (this.disabled()) return;
    if (this.liste().includes(option)) { this.valueChange.emit(this.liste().filter(v => v !== option)); return; }
    if (!(this.schema().items?.enum ?? []).includes(option as string) || this.liste().length >= (this.schema().maxItems ?? Infinity)) return;
    this.valueChange.emit([...this.liste(), option]);
  }
  changerPremier(valeur: unknown) { this.valueChange.emit([valeur, ...this.liste().slice(1)]); }
  changerElement(index: number, valeur: unknown) { this.valueChange.emit(this.liste().map((v, i) => i === index ? valeur : v)); }
  ajouter() { this.valueChange.emit([...this.liste(), this.initial(this.schema().items ?? {})]); }
  retirer(index: number) { this.valueChange.emit(this.liste().filter((_, i) => i !== index)); }
  private initial(schema: Schema): unknown { return schema.type === 'object' ? {} : schema.type === 'array' ? [] : schema.type === 'boolean' ? false : schema.type === 'integer' || schema.type === 'number' ? 0 : ''; }
}
