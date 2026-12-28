import { Component, computed, inject, input, output } from '@angular/core';
import { PERSONNAGE_API, TIRAGE_CARACTERISTIQUES, TIRAGE_TEST } from '@thomas-schaller/personnage-core';
import { FicheExterne } from '@thomas-schaller/personnage-ui';
import { Personnage } from '../common/personnage.model';
import { SystemeJeu } from '../common/systeme-jeu.model';
import { DesApi } from '../common/des-api';
import { GestionPersonnageApi } from './gestion-personnage-api';
import { PersonnageInformations } from './personnage-informations';
import { FicheCarnetAdapter } from './fiche-carnet-adapter';

@Component({
  selector: 'app-fiche-externe-carnet',
  imports: [FicheExterne, PersonnageInformations],
  providers: [
    { provide: PERSONNAGE_API, useFactory: () => inject(FicheExterneCarnet).adapter },
    { provide: TIRAGE_CARACTERISTIQUES, useFactory: () => inject(FicheExterneCarnet).adapter },
    { provide: TIRAGE_TEST, useExisting: DesApi },
  ],
  styles: [`
    :host {
      display: block;
      --personnage-text: var(--mat-sys-on-surface);
      --personnage-surface: var(--mat-sys-surface-container-low);
      --personnage-subtle: var(--mat-sys-surface-container);
      --personnage-border: var(--mat-sys-outline-variant);
      --personnage-muted: var(--mat-sys-on-surface-variant);
      --personnage-primary: var(--mat-sys-primary);
      --personnage-selected: var(--mat-sys-secondary-container);
      --personnage-selected-text: var(--mat-sys-on-secondary-container);
      --personnage-error: var(--mat-sys-error);
      --personnage-error-bg: var(--mat-sys-error-container);
      --personnage-error-text: var(--mat-sys-on-error-container);
    }
  `],
  template: `
    <app-fiche-externe
      [nom]="personnage().name"
      [systeme]="systemeGestionnaire()"
      [referenceId]="personnage().referenceFiche?.id ?? null"
      (saved)="saved.emit()"
      (cancelled)="fermerSansModification()"
    >
      <div inventaire-complement>
        @if (personnage().id) {
          <app-personnage-informations [personnage]="personnage()" [aventureId]="aventureId()"
            [inventaireSeul]="true" (saved)="inventaireSaved.emit()" />
        }
      </div>
    </app-fiche-externe>
  `,
})
export class FicheExterneCarnet {
  readonly aventureId = input.required<string>();
  readonly personnage = input.required<Personnage>();
  readonly systeme = input.required<SystemeJeu>();
  readonly creationJoueur = input(false);
  readonly saved = output<void>();
  readonly inventaireSaved = output<void>();
  readonly cancelled = output<void>();
  readonly systemeGestionnaire = computed(() =>
    this.systeme() === 'DND_5E_2024' ? 'DND_2024' : 'THE_ONE_RING_2E',
  );

  readonly adapter = new FicheCarnetAdapter(
    inject(GestionPersonnageApi),
    inject(DesApi),
    () => {
      const personnage = this.personnage();
      if (!personnage.id && !this.creationJoueur()) throw new Error('Personnage non enregistré dans le carnet.');
      return {
        aventure: this.aventureId(),
        personnage: personnage.id ?? null,
        nom: personnage.name,
        reference: personnage.referenceFiche?.id ?? null,
      };
    },
  );

  fermerSansModification() {
    // Une fiche rattachée doit rester visible dans le carnet, même sans autre mutation.
    if (this.adapter.aRattache) this.saved.emit();
    else this.cancelled.emit();
  }
}
