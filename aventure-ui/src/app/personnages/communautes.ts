import { Component, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AventureService } from '../aventures/aventure.service';
import { AventureStore } from '../aventures/aventure.store';
import { Aventure } from '../common/aventure.model';
import { Communaute, TailleCommunaute, TAILLES_COMMUNAUTE } from '../common/communaute.model';
import { PonderationControl } from '../common/ponderation-control';

@Component({
  selector: 'app-communautes',
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, PonderationControl],
  template: `
    <section class="flex flex-col gap-4 py-4" aria-labelledby="communautes-titre">
      <h3 id="communautes-titre" class="text-xl font-semibold">Communautés</h3>
      <h4 class="text-lg">Ajouter une communauté</h4>
      <form [formGroup]="form" (ngSubmit)="ajouter()" class="flex flex-wrap items-start gap-3">
        <mat-form-field>
          <mat-label>Nom de la communauté</mat-label>
          <input matInput formControlName="nom" maxlength="255" required />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Taille</mat-label>
          <mat-select formControlName="taille" required>
            @for (taille of tailles; track taille) { <mat-option [value]="taille">{{ libelles[taille] }}</mat-option> }
          </mat-select>
        </mat-form-field>
        <mat-form-field class="min-w-48 flex-1">
          <mat-label>Description</mat-label>
          <textarea matInput formControlName="description" maxlength="2000"></textarea>
        </mat-form-field>
        <button matButton="filled" type="submit" [disabled]="saving() || form.invalid || !form.controls.nom.value.trim()">Ajouter une communauté</button>
      </form>
      @if (error()) { <p role="alert" class="text-sm">{{ error() }}</p> }
      <ul aria-label="Communautés de l’aventure" class="divide-y divide-emerald-900/60 border-y border-emerald-900/60">
        @for (communaute of aventure().communautes; track communaute.id ?? $index) {
          <li class="py-3">
            <div class="flex flex-wrap items-center gap-3">
              <span class="material-symbols-outlined text-emerald-300" aria-hidden="true">location_city</span>
              <div class="min-w-0 flex-1">
                <h4 class="break-words font-semibold text-emerald-50">{{ communaute.nom }}</h4>
                <p class="text-xs text-emerald-100/60">{{ communaute.taille ? libelles[communaute.taille] : 'Taille non renseignée' }}</p>
              </div>
              <app-ponderation [value]="communaute.ponderation ?? 1" [label]="communaute.nom"
                [disabled]="saving() || !communaute.id" (valueChange)="modifierPonderation(communaute, $event)" />
            </div>
            @if (communaute.image) {
              <img [src]="communaute.image" [alt]="'Image de ' + communaute.nom"
                class="mt-3 block h-auto w-full max-w-4xl" loading="lazy" />
            }
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <input #imageInput type="file" accept="image/png,image/jpeg,image/webp" class="hidden"
                [attr.aria-label]="'Image de ' + communaute.nom" (change)="modifierImage(communaute, $event)" />
              <button matButton type="button" [disabled]="saving() || !communaute.id" (click)="imageInput.click()">{{ communaute.image ? 'Modifier l’image' : 'Ajouter une image' }}</button>
              @if (communaute.image) {
                <button matButton type="button" [disabled]="saving() || !communaute.id" (click)="supprimerImage(communaute)">Supprimer l’image</button>
              }
            </div>
            @if (communaute.description) { <p class="mt-2 whitespace-pre-wrap break-words text-sm text-emerald-100/80">{{ communaute.description }}</p> }
            @if (communaute.dirigeant || communaute.individusNotables?.length || communaute.traitsDistinctifs || communaute.calamiteActuelle || communaute.estCelebrePour || communaute.lieuxInteret) {
              <details class="mt-2 text-sm text-emerald-100/80">
                <summary class="cursor-pointer text-emerald-200">Détails de la communauté</summary>
                @if (communaute.dirigeant; as dirigeant) { <p>Dirigeant : {{ dirigeant.name }}</p> }
                @if (communaute.individusNotables?.length) {
                  <p>Personnages notables :</p>
                  <ul class="list-inside list-disc">@for (personnage of communaute.individusNotables; track personnage.id ?? $index) { <li>{{ personnage.name }}</li> }</ul>
                }
                @if (communaute.traitsDistinctifs) { <p>Traits distinctifs : {{ communaute.traitsDistinctifs }}</p> }
                @if (communaute.calamiteActuelle) { <p>Calamité actuelle : {{ communaute.calamiteActuelle }}</p> }
                @if (communaute.estCelebrePour) { <p>Célèbre pour : {{ communaute.estCelebrePour }}</p> }
                @if (communaute.lieuxInteret) { <p>Lieux d’intérêt : {{ communaute.lieuxInteret }}</p> }
              </details>
            }
          </li>
        } @empty { <li class="py-5 text-sm text-emerald-100/60">Aucune communauté pour cette aventure.</li> }
      </ul>
    </section>
  `,
})
export class Communautes {
  aventure = input.required<Aventure>();
  private service = inject(AventureService);
  private store = inject(AventureStore);
  readonly tailles: TailleCommunaute[] = ['VILLAGE', 'BOURGADE', 'VILLE'];
  readonly libelles = TAILLES_COMMUNAUTE;
  saving = signal(false);
  error = signal('');
  form = new FormGroup({
    nom: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(255)] }),
    taille: new FormControl<TailleCommunaute>('VILLAGE', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(2000)] }),
  });

  ajouter() {
    if (this.saving() || this.form.invalid || !this.form.controls.nom.value.trim()) return;
    const valeurs = { ...this.form.getRawValue(), nom: this.form.controls.nom.value.trim() };
    this.executer(this.service.addCommunaute(this.aventure().id, valeurs), () => {
      this.form.controls.nom.reset(); this.form.controls.description.reset();
    });
  }

  async modifierImage(communaute: Communaute, event: Event) {
    const input = event.target as HTMLInputElement;
    const fichier = input.files?.[0];
    const aventureId = this.aventure().id;
    input.value = '';
    if (!fichier || !communaute.id || this.saving()) return;
    this.error.set('');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(fichier.type) || fichier.size > 5 * 1024 * 1024) {
      this.error.set('Choisissez une image PNG, JPEG ou WebP de 5 Mo maximum.');
      return;
    }
    this.saving.set(true);
    try {
      const image = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(fichier);
      });
      this.saving.set(false);
      this.executer(this.service.modifierImageCommunaute(aventureId, communaute.id, image));
    } catch {
      this.saving.set(false); this.error.set('Impossible de lire cette image.');
    }
  }

  supprimerImage(communaute: Communaute) {
    if (!communaute.id || this.saving()) return;
    this.executer(this.service.modifierImageCommunaute(this.aventure().id, communaute.id, null));
  }

  modifierPonderation(communaute: Communaute, ponderation: number) {
    if (this.saving() || !communaute.id) return;
    this.executer(this.service.modifierPonderationCommunaute(this.aventure().id, communaute.id, ponderation));
  }

  private executer(request: import('rxjs').Observable<unknown>, success = () => {}) {
    this.saving.set(true); this.error.set('');
    request.subscribe({
      next: () => { this.saving.set(false); success(); this.store.loadAll(); },
      error: () => { this.saving.set(false); this.error.set('Impossible d’enregistrer la communauté. Vos saisies sont conservées.'); },
    });
  }
}
