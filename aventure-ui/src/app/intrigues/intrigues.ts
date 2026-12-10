import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { AventureStore } from '../aventures/aventure.store';
import { LIBELLES_STATUTS_INTRIGUE, Objectif } from '../common/objectif.model';
import { IntrigueFormDialog } from './intrigue-form-dialog';
import { PonderationControl } from '../common/ponderation-control';
import { AventureService } from '../aventures/aventure.service';

@Component({
  selector: 'app-intrigues',
  imports: [MatButtonModule, PonderationControl],
  template: `
    <section class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-3xl font-semibold text-emerald-100">Intrigues</h1>
        <button matButton="filled" type="button" [disabled]="store.loading() || !aventure()" (click)="ouvrir()">
          <span class="material-symbols-outlined mr-2 align-middle" aria-hidden="true">add</span>
          Nouvelle intrigue
        </button>
      </div>
      @if (error()) { <p role="alert" class="text-sm">{{ error() }}</p> }
      @if (store.loading()) {
        <p role="status" class="py-5 text-center text-emerald-100/60">Chargement des intrigues…</p>
      } @else if (aventure(); as aventure) {
        @if (aventure.objectifs?.length) {
          <ul aria-label="Intrigues de l’aventure" class="divide-y divide-emerald-900/60 border-y border-emerald-900/60">
            @for (intrigue of aventure.objectifs; track intrigue.id ?? $index) {
              <li class="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <p class="min-w-0 basis-full truncate text-sm sm:flex-1 sm:basis-0 text-emerald-50" [title]="intrigue.description">{{ intrigue.description }}</p>
                <span class="inline-flex shrink-0 items-center gap-1.5 text-xs text-emerald-100/70 sm:w-24">
                  <span class="material-symbols-outlined text-base" aria-hidden="true">{{ intrigue.statut === 'RESOLVED' ? 'check_circle' : intrigue.statut === 'FAILED' ? 'cancel' : 'flag' }}</span>
                  {{ libelles[intrigue.statut] ?? 'État non renseigné' }}
                </span>
                <app-ponderation [value]="intrigue.ponderation ?? 1" [label]="intrigue.description"
                  [disabled]="saving() || !intrigue.id" (valueChange)="modifierPonderation(intrigue, $event)" />
                <button matIconButton type="button" class="shrink-0" [disabled]="saving() || !intrigue.id"
                  [attr.aria-label]="'Modifier l’intrigue : ' + intrigue.description" title="Modifier l’intrigue" (click)="ouvrir(intrigue)">
                  <span class="material-symbols-outlined" aria-hidden="true">edit</span>
                </button>
              </li>
            }
          </ul>
        } @else {
          <p class="py-5 text-center text-sm text-emerald-100/60">
            Aucune intrigue pour cette aventure. Ajoutez une quête, une mission ou un objectif à poursuivre.
          </p>
        }
      } @else {
        <p role="alert" class="py-5 text-center">Impossible d’afficher cette aventure. Vérifiez qu’elle existe et rechargez la page.</p>
      }
    </section>
  `,
})
export class Intrigues {
  readonly store = inject(AventureStore);
  private dialog = inject(MatDialog);
  private service = inject(AventureService);
  saving = signal(false);
  error = signal('');
  private id = signal('');
  readonly libelles = LIBELLES_STATUTS_INTRIGUE;
  aventure = computed(() => {
    const aventure = this.store.selectedAventure();
    return aventure?.id === this.id() ? aventure : undefined;
  });

  constructor() {
    inject(ActivatedRoute).paramMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const id = params.get('id') ?? '';
      this.id.set(id);
      this.store.select(id);
    });
  }

  modifierPonderation(intrigue: Objectif, ponderation: number) {
    const aventure = this.aventure();
    if (!aventure || !intrigue.id || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.service.modifierPonderationIntrigue(aventure.id, intrigue.id, ponderation).subscribe({
      next: () => { this.saving.set(false); this.store.loadAll(); },
      error: () => { this.saving.set(false); this.error.set('Impossible d’enregistrer la pondération.'); },
    });
  }

  ouvrir(intrigue?: Objectif) {
    const aventure = this.aventure();
    if (!aventure || this.store.loading() || this.saving()) return;
    this.dialog.open(IntrigueFormDialog, {
      data: { aventureId: aventure.id, intrigue }, width: '600px', maxWidth: 'calc(100vw - 24px)',
    });
  }
}
