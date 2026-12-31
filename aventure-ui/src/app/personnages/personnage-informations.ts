import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Personnage } from '../common/personnage.model';
import { AventureService } from '../aventures/aventure.service';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-personnage-informations',
  imports: [NgTemplateOutlet, FormsModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <section class="flex flex-col gap-3" [attr.aria-label]="'Informations de ' + personnage().name">
      @if (!inventaireSeul()) {
      @if (identite()) {
        <form (ngSubmit)="enregistrerNom()">
          <mat-form-field class="w-full"><mat-label>Nom du personnage (vide : Inconnu)</mat-label>
            <input matInput name="nom" [(ngModel)]="nom" maxlength="255" [disabled]="occupe() || disabled()" />
          </mat-form-field>
          <p>Les noms déjà affichés dans les dialogues sont conservés.</p>
          <button matButton type="submit" [disabled]="occupe() || disabled()">Enregistrer le nom</button>
          <button matButton type="button" [disabled]="occupe()" (click)="identite.set(false)">Annuler</button>
        </form>
      } @else {
        <button matButton type="button" [disabled]="occupe() || disabled() || !personnage().id" (click)="modifierNom()">Nommer ou renommer le personnage</button>
      }
      <label>Couleur des dialogues
        <input type="color" [value]="personnage().couleur || '#6750a4'" [disabled]="occupe() || disabled() || !personnage().id" (change)="enregistrerCouleur($any($event.target).value)" />
      </label>
      @if (personnage().couleur) { <button matButton type="button" [disabled]="occupe() || disabled()" (click)="enregistrerCouleur('')">Retirer la couleur</button> }
      @if (edition()) {
        <form (ngSubmit)="enregistrerDescription()">
          <mat-form-field class="w-full"><mat-label>Description du personnage</mat-label>
            <textarea matInput name="description" [(ngModel)]="description" rows="5" maxlength="2000" [disabled]="occupe() || disabled()"></textarea>
          </mat-form-field>
          <button matButton type="submit" [disabled]="occupe() || disabled()">Enregistrer la description</button>
          <button matButton type="button" [disabled]="occupe()" (click)="edition.set(false)">Annuler</button>
        </form>
      } @else {
        <p class="whitespace-pre-wrap break-words">{{ personnage().description || 'Description non renseignée.' }}</p>
        <div><button matButton type="button" [disabled]="occupe() || disabled() || !personnage().id" (click)="modifierDescription()">Modifier la description</button></div>
      }
      <details>
        <summary class="cursor-pointer text-primary">Historique du personnage</summary>
        <p class="my-3 whitespace-pre-wrap break-words">{{ personnage().historique || 'Aucun historique renseigné.' }}</p>
        <form (ngSubmit)="ajouterHistorique()">
          <mat-form-field class="w-full"><mat-label>Nouvel événement de l’historique</mat-label>
            <textarea matInput name="historique" [(ngModel)]="historique" rows="3" maxlength="2000" [disabled]="occupe() || disabled()"></textarea>
          </mat-form-field>
          <button matButton type="submit" [disabled]="occupe() || disabled() || !personnage().id || !historique.trim()">Ajouter à l’historique</button>
        </form>
      </details>
      }
      @if (afficherInventaire()) {
        @if (inventaireSeul()) {
          <ng-container [ngTemplateOutlet]="inventaire" />
        } @else {
          <details>
            <summary class="cursor-pointer text-primary">Inventaire ({{ personnage().inventaire?.length ?? 0 }})</summary>
            <ng-container [ngTemplateOutlet]="inventaire" />
          </details>
        }
      }
      <ng-template #inventaire>
        <ul class="my-3 list-inside list-disc">
          @for (objet of personnage().inventaire; track $index) { <li class="whitespace-pre-wrap break-words">{{ objet }}</li> }
          @empty { @if (!inventaireSeul()) { <li class="list-none">Inventaire vide.</li> } }
        </ul>
        <form (ngSubmit)="ajouterObjet()">
          <mat-form-field class="w-full"><mat-label>Objet à ajouter</mat-label>
            <input matInput name="objet" [(ngModel)]="objet" maxlength="2000" [disabled]="occupe() || disabled()">
          </mat-form-field>
          <button matButton type="submit" [disabled]="occupe() || disabled() || !personnage().id || !objet.trim()">Ajouter à l’inventaire</button>
        </form>
      </ng-template>
      @if (erreur()) { <p role="alert" class="text-error">{{ erreur() }}</p> }
    </section>
  `,
})
export class PersonnageInformations {
  personnage = input.required<Personnage>();
  aventureId = input.required<string>();
  disabled = input(false);
  afficherInventaire = input(true);
  inventaireSeul = input(false);
  saved = output<void>();
  busyChange = output<boolean>();
  edition = signal(false); occupe = signal(false); erreur = signal('');
  identite = signal(false); nom = '';
  description = ''; historique = ''; objet = '';
  private service = inject(AventureService);
  modifierDescription() { this.description = this.personnage().description ?? ''; this.erreur.set(''); this.edition.set(true); }
  modifierNom() { this.nom = this.personnage().name === 'Inconnu' ? '' : this.personnage().name; this.identite.set(true); }
  enregistrerNom() {
    if (!this.possible()) return;
    this.executer(this.service.modifierNomPersonnage(this.aventureId(), this.personnage().id!, this.nom), () => this.identite.set(false));
  }
  enregistrerCouleur(couleur: string) {
    if (!this.possible()) return;
    this.executer(this.service.modifierCouleurPersonnage(this.aventureId(), this.personnage().id!, couleur), () => {});
  }
  enregistrerDescription() {
    if (!this.possible() || this.description.length > 2000) return;
    this.executer(this.service.modifierDescriptionPersonnage(this.aventureId(), this.personnage().id!, this.description), () => this.edition.set(false));
  }
  ajouterHistorique() {
    if (!this.possible() || !this.historique.trim() || this.historique.length > 2000) return;
    this.executer(this.service.ajouterHistoriquePersonnage(this.aventureId(), this.personnage().id!, this.historique.trim()), () => this.historique = '');
  }
  ajouterObjet() {
    if (!this.possible() || !this.objet.trim() || this.objet.length > 2000) return;
    this.executer(this.service.ajouterInventairePersonnage(this.aventureId(), this.personnage().id!, this.objet.trim()), () => this.objet = '');
  }
  private possible() { return !!this.personnage().id && !this.occupe() && !this.disabled(); }
  private executer(requete: Observable<void>, succes: () => void) {
    this.occupe.set(true); this.busyChange.emit(true); this.erreur.set('');
    requete.subscribe({ next: () => { this.occupe.set(false); this.busyChange.emit(false); succes(); this.saved.emit(); },
      error: () => { this.occupe.set(false); this.busyChange.emit(false); this.erreur.set('Enregistrement impossible. Vos saisies sont conservées.'); } });
  }
}
