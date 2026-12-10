import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { AventureService } from '../aventures/aventure.service';
import { AventureStore } from '../aventures/aventure.store';
import { LIBELLES_STATUTS_INTRIGUE, Objectif, StatutIntrigue } from '../common/objectif.model';

export interface IntrigueFormData {
  aventureId: string;
  intrigue?: Objectif;
}

@Component({
  selector: 'app-intrigue-form-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ data.intrigue ? 'Modifier l’intrigue' : 'Nouvelle intrigue' }}</h2>
    <form [formGroup]="form" (ngSubmit)="enregistrer()">
      <mat-dialog-content class="flex flex-col gap-4">
        <mat-form-field class="w-full">
          <mat-label>Description de l’intrigue</mat-label>
          <textarea matInput formControlName="description" rows="6" maxlength="5000" required></textarea>
          <mat-hint>Décrivez la quête, la mission ou l’objectif à poursuivre.</mat-hint>
          @if (form.controls.description.touched && !form.controls.description.value.trim()) {
            <mat-error>La description est obligatoire.</mat-error>
          }
        </mat-form-field>
        @if (data.intrigue) {
          <mat-form-field class="w-full">
            <mat-label>État</mat-label>
            <mat-select formControlName="statut" required>
              @for (statut of statuts; track statut) {
                <mat-option [value]="statut">{{ libelles[statut] }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        }
        @if (error()) { <p role="alert" class="text-sm">{{ error() }}</p> }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" [disabled]="saving()" (click)="dialog.close()">Annuler</button>
        <button matButton="filled" type="submit" [disabled]="saving() || form.invalid || !form.controls.description.value.trim()">
          {{ saving() ? 'Enregistrement…' : 'Enregistrer' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
})
export class IntrigueFormDialog {
  readonly data = inject<IntrigueFormData>(MAT_DIALOG_DATA);
  readonly dialog = inject(MatDialogRef<IntrigueFormDialog>);
  private service = inject(AventureService);
  private store = inject(AventureStore);
  readonly libelles = LIBELLES_STATUTS_INTRIGUE;
  readonly statuts: StatutIntrigue[] = ['ACTIVE', 'RESOLVED', 'FAILED'];
  saving = signal(false);
  error = signal('');
  form = new FormGroup({
    description: new FormControl(this.data.intrigue?.description ?? '', { nonNullable: true,
      validators: [Validators.required, Validators.maxLength(5000)] }),
    statut: new FormControl<StatutIntrigue>(this.data.intrigue?.statut ?? 'ACTIVE', { nonNullable: true,
      validators: [Validators.required] }),
  });

  enregistrer() {
    if (this.saving() || this.form.invalid || !this.form.controls.description.value.trim()) return;
    if (this.data.intrigue && !this.data.intrigue.id) {
      this.error.set('Impossible d’identifier cette intrigue. Rechargez la page.');
      return;
    }
    const intrigue = { ...this.form.getRawValue(), description: this.form.controls.description.value.trim() };
    const request = this.data.intrigue
      ? this.service.modifierObjectif(this.data.aventureId, { ...intrigue, id: this.data.intrigue.id })
      : this.service.addObjectif(this.data.aventureId, intrigue.description);
    this.saving.set(true);
    this.error.set('');
    this.form.disable();
    this.dialog.disableClose = true;
    request.subscribe({
      next: () => { this.store.loadAll(); this.dialog.close(true); },
      error: () => {
        this.saving.set(false);
        this.form.enable();
        this.dialog.disableClose = false;
        this.error.set('Impossible d’enregistrer l’intrigue. Vos modifications sont conservées dans le formulaire.');
      },
    });
  }
}
