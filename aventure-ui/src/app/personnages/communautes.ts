import { afterNextRender, Component, computed, ElementRef, inject, Injector, input, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AventureService } from '../aventures/aventure.service';
import { AventureStore } from '../aventures/aventure.store';
import { Aventure } from '../common/aventure.model';
import { Communaute, SaisieCommunaute, TailleCommunaute, TAILLES_COMMUNAUTE } from '../common/communaute.model';
import { Personnage } from '../common/personnage.model';
import { PonderationControl } from '../common/ponderation-control';

@Component({
  selector: 'app-communautes',
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, PonderationControl],
  template: `
    <section class="flex flex-col gap-4 py-4" aria-labelledby="communautes-titre">
      <h3 id="communautes-titre" class="text-xl font-semibold">Communautés</h3>
      @if (!formulaireOuvert()) {
        <div><button matButton="filled" type="button" [disabled]="saving()" (click)="ouvrirCreation()">Ajouter une communauté</button></div>
      }
      @if (formulaireOuvert()) {
      <h4 class="text-lg">{{ edition() ? 'Modifier la communauté' : 'Ajouter une communauté' }}</h4>
      <form [formGroup]="form" (ngSubmit)="ajouter()" class="flex flex-wrap items-start gap-3">
        <mat-form-field>
          <mat-label>Nom de la communauté</mat-label>
          <input #nomCommunaute matInput formControlName="nom" maxlength="255" required />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Taille</mat-label>
          <mat-select formControlName="taille" required>
            @for (taille of tailles; track taille) { <mat-option [value]="taille">{{ libelles[taille] }}</mat-option> }
          </mat-select>
        </mat-form-field>
        <mat-form-field class="w-full basis-full">
          <mat-label>Description</mat-label>
          <textarea matInput formControlName="description" maxlength="2000" rows="6" class="resize-y"></textarea>
        </mat-form-field>
        <mat-form-field class="w-full basis-full">
          <mat-label>Traits distinctifs</mat-label>
          <textarea matInput formControlName="traitsDistinctifs" rows="6" class="resize-y"></textarea>
          <mat-hint>Un trait par ligne.</mat-hint>
        </mat-form-field>
        <mat-form-field class="min-w-48 flex-1">
          <mat-label>Célèbre pour</mat-label>
          <textarea matInput formControlName="estCelebrePour" maxlength="2000"></textarea>
        </mat-form-field>
        <mat-form-field class="min-w-48 flex-1">
          <mat-label>Calamité actuelle</mat-label>
          <textarea matInput formControlName="calamiteActuelle" maxlength="2000"></textarea>
        </mat-form-field>
        <mat-form-field class="w-full basis-full">
          <mat-label>Lieux dignes d’intérêt</mat-label>
          <textarea matInput formControlName="lieuxInteret" rows="6" class="resize-y"></textarea>
          <mat-hint>Un lieu par ligne.</mat-hint>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Dirigeant</mat-label>
          <mat-select formControlName="dirigeantId">
            <mat-option [value]="null">Aucun dirigeant</mat-option>
            @for (personnage of personnagesDisponibles(); track personnage.id) {
              <mat-option [value]="personnage.id">{{ personnage.name }}{{ personnage.description ? ' — ' + personnage.description.slice(0, 60) : '' }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Individus notables</mat-label>
          <mat-select formControlName="individusNotablesIds" multiple>
            @for (personnage of personnagesDisponibles(); track personnage.id) {
              <mat-option [value]="personnage.id">{{ personnage.name }}{{ personnage.description ? ' — ' + personnage.description.slice(0, 60) : '' }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Valeur de l’objet le plus cher (PO)</mat-label>
          <input matInput type="number" formControlName="valeurObjetLePlusCher" min="0" step="0.01" />
          @if (form.controls.valeurObjetLePlusCher.invalid) { <mat-error>Saisissez une valeur positive ou nulle, avec au plus deux décimales.</mat-error> }
        </mat-form-field>
        <button matButton type="button" [disabled]="saving()" (click)="annulerEdition()">Annuler</button>
        <button matButton="filled" type="submit" [disabled]="saving() || form.invalid || !form.controls.nom.value.trim()">{{ edition() ? 'Enregistrer les modifications' : 'Ajouter une communauté' }}</button>
      </form>
      }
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
              <button matButton type="button" [disabled]="saving() || !communaute.id" (click)="modifier(communaute)">Modifier la communauté</button>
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
            @if (communaute.dirigeant || communaute.individusNotables?.length || communaute.traitsDistinctifs?.length || communaute.calamiteActuelle || communaute.estCelebrePour || communaute.lieuxInteret?.length || communaute.valeurObjetLePlusCher != null) {
              <details class="mt-2 text-sm text-emerald-100/80">
                <summary class="cursor-pointer text-emerald-200">Détails de la communauté</summary>
                @if (communaute.dirigeant; as dirigeant) { <p>Dirigeant : {{ dirigeant.name }}</p> }
                @if (communaute.individusNotables?.length) {
                  <p>Personnages notables :</p>
                  <ul class="list-inside list-disc">@for (personnage of communaute.individusNotables; track personnage.id ?? $index) { <li>{{ personnage.name }}</li> }</ul>
                }
                @if (communaute.traitsDistinctifs?.length) {
                  <p>Traits distinctifs :</p><ul class="list-inside list-disc">@for (trait of communaute.traitsDistinctifs; track $index) { <li>{{ trait }}</li> }</ul>
                }
                @if (communaute.calamiteActuelle) { <p>Calamité actuelle : {{ communaute.calamiteActuelle }}</p> }
                @if (communaute.estCelebrePour) { <p>Célèbre pour : {{ communaute.estCelebrePour }}</p> }
                @if (communaute.lieuxInteret?.length) {
                  <p>Lieux dignes d’intérêt :</p><ul class="list-inside list-disc">@for (lieu of communaute.lieuxInteret; track $index) { <li>{{ lieu }}</li> }</ul>
                }
                @if (communaute.valeurObjetLePlusCher != null) { <p>Objet le plus cher : {{ valeurPo(communaute.valeurObjetLePlusCher!) }} PO</p> }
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
  formulaireOuvert = signal(false);
  edition = signal<Communaute | null>(null);
  private injector = inject(Injector);
  private nomInput = viewChild<ElementRef<HTMLInputElement>>('nomCommunaute');
  personnagesDisponibles = computed(() => {
    const aventure = this.aventure();
    const candidats = [...(aventure.personnages ?? []), ...(aventure.communautes ?? []).flatMap(c =>
      [...(c.dirigeant ? [c.dirigeant] : []), ...(c.individusNotables ?? [])])];
    const uniques = new Map<string, Personnage>();
    for (const personnage of candidats) if (personnage.id && !uniques.has(personnage.id)) uniques.set(personnage.id, personnage);
    return Array.from(uniques.values());
  });
  saving = signal(false);
  error = signal('');
  form = new FormGroup({
    nom: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(255)] }),
    taille: new FormControl<TailleCommunaute>('VILLAGE', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(2000)] }),
    traitsDistinctifs: new FormControl('', { nonNullable: true }),
    estCelebrePour: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(2000)] }),
    calamiteActuelle: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(2000)] }),
    lieuxInteret: new FormControl('', { nonNullable: true }),
    dirigeantId: new FormControl<string | null>(null),
    individusNotablesIds: new FormControl<string[]>([], { nonNullable: true }),
    valeurObjetLePlusCher: new FormControl<number | null>(null, [Validators.min(0), Validators.pattern(/^\d+(?:\.\d{1,2})?$/)]),
  });

  ajouter() {
    if (this.saving() || this.form.invalid || !this.form.controls.nom.value.trim()) return;
    const valeurs = this.form.getRawValue();
    const liste = (texte: string) => texte.split(/\r?\n/).map(v => v.trim()).filter(Boolean);
    const saisie: SaisieCommunaute = { ...valeurs, nom: valeurs.nom.trim(),
      traitsDistinctifs: liste(valeurs.traitsDistinctifs), lieuxInteret: liste(valeurs.lieuxInteret) };
    if ([...saisie.traitsDistinctifs, ...saisie.lieuxInteret].some(v => v.length > 2000)) {
      this.error.set('Chaque trait ou lieu est limité à 2 000 caractères.'); return;
    }
    const id = this.edition()?.id;
    const request = id ? this.service.modifierCommunaute(this.aventure().id, id, saisie)
      : this.service.addCommunaute(this.aventure().id, saisie);
    this.executer(request, () => this.annulerEdition());
  }

  ouvrirCreation() {
    if (this.saving()) return;
    this.annulerEdition();
    this.afficherFormulaire();
  }

  private afficherFormulaire() {
    this.formulaireOuvert.set(true);
    afterNextRender(() => this.nomInput()?.nativeElement.focus(), { injector: this.injector });
  }

  modifier(communaute: Communaute) {
    if (this.saving() || !communaute.id) return;
    this.edition.set(communaute); this.error.set('');
    this.form.setValue({ nom: communaute.nom, taille: communaute.taille ?? 'VILLAGE', description: communaute.description ?? '',
      traitsDistinctifs: (communaute.traitsDistinctifs ?? []).join('\n'), estCelebrePour: communaute.estCelebrePour ?? '',
      calamiteActuelle: communaute.calamiteActuelle ?? '', lieuxInteret: (communaute.lieuxInteret ?? []).join('\n'),
      dirigeantId: communaute.dirigeant?.id ?? null, individusNotablesIds: (communaute.individusNotables ?? []).flatMap(p => p.id ? [p.id] : []),
      valeurObjetLePlusCher: communaute.valeurObjetLePlusCher ?? null });
    this.afficherFormulaire();
  }

  annulerEdition() { this.edition.set(null); this.form.reset(); this.formulaireOuvert.set(false); this.error.set(''); }

  valeurPo(valeur: number) { return valeur.toLocaleString('fr-FR', { maximumFractionDigits: 2 }); }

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
