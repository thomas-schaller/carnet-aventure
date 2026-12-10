import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormControl, FormRecord, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { Personnage } from '../common/personnage.model';
import { AventureService } from '../aventures/aventure.service';

@Component({
  selector: 'app-fiche-edition',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <section class="flex flex-col gap-4">
      <h3 class="text-xl">Modifier la fiche de {{ personnage().name }}</h3>
      <p>Les choix de création sont conservés. Les compétences D&D correspondent aux bonus totaux ; celles de L’Anneau Unique aux rangs.</p>
      <form (submit)="$event.preventDefault(); enregistrer()" class="flex flex-col gap-4">
        <mat-form-field><mat-label>Niveau</mat-label><input matInput type="number" [formControl]="niveau" min="1" [max]="dnd() ? 20 : null"></mat-form-field>
        <h4>Caractéristiques</h4>
        <div class="grid gap-3 sm:grid-cols-3">
          @for (nom of nomsAttributs; track nom) {
            <mat-form-field><mat-label>{{ libelle(nom) }}</mat-label><input matInput type="number" [formControl]="attributs.controls[nom]" min="1" [max]="dnd() ? 30 : null"></mat-form-field>
          }
        </div>
        <h4>Compétences</h4>
        <div class="grid gap-3 sm:grid-cols-3">
          @for (nom of nomsCompetences; track nom) {
            <mat-form-field><mat-label>{{ libelle(nom) }}</mat-label><input matInput type="number" [formControl]="competences.controls[nom]" [min]="dnd() ? null : 0" [max]="dnd() ? null : 6"></mat-form-field>
          }
        </div>
        @if (erreur()) { <p role="alert" class="text-error">{{ erreur() }}</p> }
        <div class="flex flex-wrap gap-3">
          <button matButton="filled" type="submit" [disabled]="saving() || niveau.invalid || attributs.invalid || competences.invalid">Enregistrer la fiche</button>
          <button matButton type="button" [disabled]="saving()" (click)="cancelled.emit()">Annuler</button>
        </div>
      </form>
    </section>
  `,
})
export class FicheEdition {
  personnage = input.required<Personnage>(); aventureId = input.required<string>();
  saved = output<void>(); cancelled = output<void>();
  niveau = new FormControl(1, { nonNullable: true });
  attributs = new FormRecord<FormControl<number>>({}); competences = new FormRecord<FormControl<number>>({});
  nomsAttributs: string[] = []; nomsCompetences: string[] = [];
  saving = signal(false); erreur = signal('');
  private service = inject(AventureService);
  dnd = () => this.personnage().fiche?.systemeJeu === 'DND_5E_2024';
  libelle(nom: string) { return nom.replaceAll('_', ' ').toLocaleLowerCase('fr-FR'); }
  constructor() {
    effect(() => {
      const fiche = this.personnage().fiche;
      if (!fiche) return;
      this.niveau.setValidators([Validators.required, Validators.min(1), Validators.pattern(/^\d+$/), ...(this.dnd() ? [Validators.max(20)] : [])]);
      this.niveau.setValue(fiche.niveau);
      for (const nom of Object.keys(this.attributs.controls)) this.attributs.removeControl(nom);
      for (const nom of Object.keys(this.competences.controls)) this.competences.removeControl(nom);
      this.nomsAttributs = Object.keys(fiche.caracteristiques); this.nomsCompetences = Object.keys(fiche.competences);
      for (const [nom, valeur] of Object.entries(fiche.caracteristiques)) this.attributs.addControl(nom, new FormControl(valeur, { nonNullable: true,
        validators: [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/), ...(this.dnd() ? [Validators.max(30)] : [])] }));
      for (const [nom, valeur] of Object.entries(fiche.competences)) this.competences.addControl(nom, new FormControl(valeur, { nonNullable: true,
        validators: [Validators.required, Validators.pattern(/^-?\d+$/), ...(!this.dnd() ? [Validators.min(0), Validators.max(6)] : [])] }));
    });
  }
  enregistrer() {
    const id = this.personnage().id;
    if (!id || this.saving() || this.niveau.invalid || this.attributs.invalid || this.competences.invalid) return;
    this.saving.set(true); this.erreur.set('');
    this.service.actualiserFiche(this.aventureId(), id, { niveau: this.niveau.value,
      caracteristiques: this.attributs.getRawValue(), competences: this.competences.getRawValue() }).subscribe({
      next: () => { this.saving.set(false); this.saved.emit(); },
      error: () => { this.saving.set(false); this.erreur.set('Impossible d’enregistrer la fiche. Vos modifications sont conservées.'); },
    });
  }
}
