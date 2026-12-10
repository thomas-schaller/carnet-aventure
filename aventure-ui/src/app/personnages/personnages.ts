import { KeyValuePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule, MatCheckboxChange } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { AventureStore } from '../aventures/aventure.store';
import { AventureService } from '../aventures/aventure.service';
import { CadrageImage, Personnage } from '../common/personnage.model';
import { DefinitionSysteme } from '../common/systeme-jeu.model';
import { PersonnageFiche } from './personnage-fiche';
import { PonderationControl } from '../common/ponderation-control';
import { MatDialog } from '@angular/material/dialog';
import { PortraitCadrageDialog } from './portrait-cadrage-dialog';

@Component({
  selector: 'app-personnages',
  styleUrl: './personnages.scss',
  imports: [KeyValuePipe, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatCheckboxModule, MatButtonModule, PersonnageFiche, PonderationControl],
  template: `
    @if (store.selectedAventure(); as aventure) {
      <section class="my-6 flex flex-col gap-4 rounded-xl border border-emerald-900 p-5">
        <h2 class="text-2xl">Personnages</h2>
        @if (error()) { <p role="alert">{{ error() }}</p> }
        @if (editing(); as personnage) {
          @if (definition(); as definition) {
            <app-personnage-fiche [aventureId]="aventure.id" [personnage]="personnage" [definition]="definition"
              (saved)="rafraichir()" (cancelled)="editing.set(null)" />
          }
        } @else {
          @for (groupe of groupesPersonnages(); track groupe.id) {
            <section class="flex flex-col gap-3" [attr.aria-labelledby]="'personnages-' + groupe.id">
              <h3 class="text-xl font-semibold" [id]="'personnages-' + groupe.id">{{ groupe.titre }} <span class="text-emerald-100/60">({{ groupe.personnages.length }})</span></h3>
              @for (personnage of groupe.personnages; track personnage.id ?? $index) {
                <article class="character-card flex flex-col gap-3 rounded-xl p-4 sm:p-5"
                  [class.character-card--player]="!!personnage.estJoueur"
                  [class.character-card--npc]="!personnage.estJoueur && !!personnage.fiche"
                  [class.character-card--npc-without-sheet]="!personnage.estJoueur && !personnage.fiche">
                  <div class="flex flex-wrap items-start gap-4">
                    @if (personnage.image) {
                      <div class="h-28 w-28 shrink-0 overflow-hidden rounded-xl">
                        <img [src]="personnage.image" [alt]="'Portrait de ' + personnage.name"
                          class="h-full w-full object-cover" loading="lazy"
                          [style.object-position]="positionImage(personnage)" [style.transform-origin]="positionImage(personnage)"
                          [style.transform]="'scale(' + (personnage.imageCadrage?.zoom ?? 1) + ')'" />
                      </div>
                    }
                    <div class="flex flex-col gap-2">
                      <input #imageInput type="file" accept="image/png,image/jpeg,image/webp" class="hidden"
                        [attr.aria-label]="'Image de ' + personnage.name" (change)="modifierImage(personnage, $event)" />
                      <button matButton type="button" [disabled]="saving() || !personnage.id" (click)="imageInput.click()">
                        {{ personnage.image ? 'Modifier l’image' : 'Ajouter une image' }}
                      </button>
                      @if (personnage.image) {
                        <button matButton type="button" [disabled]="saving()" (click)="recadrerImage(personnage)">Recadrer l’image</button>
                        <button matButton type="button" [disabled]="saving()" (click)="supprimerImage(personnage)">Supprimer l’image</button>
                      }
                    </div>
                  </div>
                  <div class="flex flex-wrap items-center gap-3">
                    <h4 class="character-name flex items-center gap-2 text-xl font-semibold">
                      <span class="material-symbols-outlined" aria-hidden="true">{{ personnage.estJoueur ? 'star' : (personnage.fiche ? 'badge' : 'person_outline') }}</span>
                      {{ personnage.name }}
                    </h4>
                    @if (!personnage.estJoueur) {
                      <app-ponderation [value]="personnage.ponderation ?? 1" [label]="personnage.name"
                        [disabled]="saving() || !personnage.id" (valueChange)="modifierPonderation(personnage, $event)" />
                    }
                    <mat-checkbox [checked]="!!personnage.estJoueur" [disabled]="saving() || !personnage.id || (!personnage.fiche && !personnage.estJoueur)"
                      (change)="modifierType(personnage, $event)">Personnage joueur</mat-checkbox>
                    <span class="character-kind">{{ personnage.estJoueur ? 'Joueur' : (personnage.fiche ? 'PNJ avec fiche' : 'PNJ sans fiche') }}</span>
                  </div>
                  @if (!personnage.fiche) { <p class="text-sm text-emerald-100/70">Ajoutez une fiche pour pouvoir marquer ce personnage comme joueur.</p> }
                  <p>{{ personnage.description }}</p>
                  @if (!personnage.fiche?.creationValidee) {
                    <p class="character-sheet-status text-sm">{{ personnage.fiche ? 'Brouillon de fiche' : 'Sans fiche de personnage' }}</p>
                  }
                  @if (personnage.fiche?.creation?.identite?.['classe']; as classe) { <p>Classe : {{ libelleChoix(classe) }}</p> }
                  @if (personnage.fiche; as fiche) {
                    <details>
                      <summary>Consulter la fiche</summary>
                      @if (fiche.creation?.identite?.['origine']; as origine) { <p>Historique : {{ libelleChoix(origine) }}</p> }
                      @if (fiche.creation?.identite?.['culture']; as culture) { <p>Culture : {{ libelleChoix(culture) }}</p> }
                      @if (fiche.creation?.identite?.['vocation']; as vocation) { <p>Vocation : {{ libelleChoix(vocation) }}</p> }
                      <h4>Caractéristiques</h4>
                      <dl class="grid gap-2 sm:grid-cols-3">@for (valeur of fiche.caracteristiques | keyvalue; track valeur.key) {
                        <div><dt>{{ valeur.key }}</dt><dd>{{ valeur.value }}</dd></div>
                      }</dl>
                      <h4>Compétences</h4>
                      <dl class="grid gap-2 sm:grid-cols-3">@for (valeur of fiche.competences | keyvalue; track valeur.key) {
                        <div><dt>{{ valeur.key }}</dt><dd>{{ valeur.value }}</dd></div>
                      }</dl>
                      @if (fiche.creation?.identite?.['equipement']; as equipement) { <h4>Équipement</h4><p class="whitespace-pre-wrap">{{ equipement }}</p> }
                      @if (fiche.creation?.identite?.['sorts']; as sorts) { <h4>Sorts</h4><p class="whitespace-pre-wrap">{{ sorts }}</p> }
                      @if (fiche.creation?.identite?.['aptitudes']; as aptitudes) { <h4>Aptitudes</h4><p class="whitespace-pre-wrap">{{ aptitudes }}</p> }
                    </details>
                  }
                  @if (definition() && personnage.id) {
                    <button matButton [disabled]="saving()" (click)="editing.set(personnage)">{{ personnage.fiche ? 'Modifier la fiche' : 'Ajouter une fiche' }}</button>
                    @if (personnage.fiche) {
                      <button matButton [disabled]="saving() || !!personnage.estJoueur" (click)="supprimer(personnage)">Supprimer la fiche</button>
                      @if (personnage.estJoueur) { <p class="text-sm text-emerald-100/70">Décochez « Personnage joueur » avant de supprimer sa fiche.</p> }
                    }
                  }
                </article>
              } @empty { <p class="text-emerald-100/60">{{ groupe.messageVide }}</p> }
            </section>
          }
          <h3 class="text-xl">Ajouter un personnage</h3>
          <p>Indiquez son nom et, si vous le souhaitez, une description. Le personnage commence non-joueur : ajoutez-lui une fiche pour activer ensuite la case « Personnage joueur ».</p>
          <form (submit)="$event.preventDefault(); ajouter()" class="flex flex-wrap gap-3">
            <mat-form-field><mat-label>Nom du personnage</mat-label><input matInput [formControl]="nom" /></mat-form-field>
            <mat-form-field><mat-label>Description</mat-label><textarea matInput [formControl]="description"></textarea></mat-form-field>
            <button type="submit" matButton="filled" [disabled]="saving() || !nom.value.trim()">Ajouter un personnage</button>
          </form>
        }
      </section>
    }
  `,
})
export class Personnages {
  store = inject(AventureStore);
  private service = inject(AventureService);
  private dialog = inject(MatDialog);
  definitions = signal<DefinitionSysteme[]>([]);
  definition = computed(() => this.definitions().find(s => s.id === this.store.selectedAventure()?.systemeJeu));
  groupesPersonnages = computed(() => {
    const personnages = this.store.selectedAventure()?.personnages ?? [];
    return [
      { id: 'joueurs', titre: 'Personnages joueurs', personnages: personnages.filter(p => p.estJoueur), messageVide: 'Aucun personnage joueur.' },
      { id: 'non-joueurs', titre: 'Personnages non-joueurs', personnages: personnages.filter(p => !p.estJoueur), messageVide: 'Aucun personnage non-joueur.' },
    ];
  });
  editing = signal<Personnage | null>(null);
  saving = signal(false);
  error = signal('');
  nom = new FormControl('', { nonNullable: true });
  description = new FormControl('', { nonNullable: true });

  constructor() {
    this.service.getSystemesJeu().subscribe({
      next: definitions => this.definitions.set(definitions),
      error: () => this.error.set('Impossible de charger les systèmes de jeu.'),
    });
  }

  libelleChoix(id: string) {
    const definition = this.definition();
    return [...(definition?.classes ?? []), ...(definition?.origines ?? []), ...(definition?.cultures ?? []), ...(definition?.vocations ?? [])]
      .find(choix => choix.id === id)?.libelle ?? id;
  }

  rafraichir() { this.editing.set(null); this.store.loadAll(); }

  async modifierImage(personnage: Personnage, event: Event) {
    const input = event.target as HTMLInputElement;
    const fichier = input.files?.[0];
    const aventure = this.store.selectedAventure();
    input.value = '';
    if (!fichier || !aventure || !personnage.id || this.saving()) return;
    this.error.set('');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(fichier.type) || fichier.size > 2 * 1024 * 1024) {
      this.error.set('Choisissez une image PNG, JPEG ou WebP de 2 Mo maximum.');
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
      this.ouvrirCadrage(personnage, image, aventure.id);
    } catch {
      this.saving.set(false);
      this.error.set('Impossible de lire cette image.');
    }
  }

  positionImage(personnage: Personnage) {
    return `${personnage.imageCadrage?.x ?? 50}% ${personnage.imageCadrage?.y ?? 50}%`;
  }

  recadrerImage(personnage: Personnage) {
    const aventure = this.store.selectedAventure();
    if (!aventure || !personnage.id || !personnage.image || this.saving()) return;
    this.ouvrirCadrage(personnage, personnage.image, aventure.id, personnage.imageCadrage);
  }

  private ouvrirCadrage(personnage: Personnage, image: string, aventureId: string, cadrage?: CadrageImage | null) {
    this.dialog.open<PortraitCadrageDialog, import('./portrait-cadrage-dialog').PortraitCadrageData, CadrageImage>(PortraitCadrageDialog, {
      data: { image, nom: personnage.name, cadrage },
      width: '520px', maxWidth: 'calc(100vw - 24px)',
    }).afterClosed().subscribe(result => {
      if (result && personnage.id) {
        this.executer(this.service.modifierImagePersonnage(aventureId, personnage.id, image, result));
      }
    });
  }

  supprimerImage(personnage: Personnage) {
    const aventure = this.store.selectedAventure();
    if (!aventure || !personnage.id || this.saving()) return;
    this.executer(this.service.modifierImagePersonnage(aventure.id, personnage.id, null));
  }

  supprimer(personnage: Personnage) {
    const aventure = this.store.selectedAventure();
    if (!aventure || !personnage.id || this.saving()) return;
    if (personnage.estJoueur) {
      this.error.set('Décochez « Personnage joueur » avant de supprimer sa fiche.');
      return;
    }
    this.executer(this.service.supprimerFiche(aventure.id, personnage.id));
  }

  modifierPonderation(personnage: Personnage, ponderation: number) {
    const aventure = this.store.selectedAventure();
    if (!aventure || !personnage.id || this.saving()) return;
    if (personnage.estJoueur) return;
    this.executer(this.service.modifierPonderationPersonnage(aventure.id, personnage.id, ponderation));
  }

  modifierType(personnage: Personnage, changement?: MatCheckboxChange) {
    const aventure = this.store.selectedAventure();
    if (!aventure || !personnage.id || this.saving()) return;
    const estJoueur = changement?.checked ?? !personnage.estJoueur;
    if (estJoueur && !personnage.fiche) {
      if (changement) changement.source.checked = false;
      this.error.set('Ajoutez une fiche avant de marquer ce personnage comme joueur.');
      return;
    }
    this.executer(this.service.modifierTypePersonnage(aventure.id, personnage.id, estJoueur),
      () => {}, () => { if (changement) changement.source.checked = !!personnage.estJoueur; });
  }

  ajouter() {
    const aventure = this.store.selectedAventure();
    if (!aventure || !this.nom.value.trim() || this.saving()) return;
    this.executer(this.service.addPersonnage(aventure.id, {
      name: this.nom.value.trim(), description: this.description.value, historique: '', inventaire: [], estJoueur: false,
    }), () => { this.nom.reset(); this.description.reset(); });
  }

  private executer(request: import('rxjs').Observable<unknown>, success = () => {}, echec = () => {}) {
    this.saving.set(true);
    this.error.set('');
    request.subscribe({
      next: () => { this.saving.set(false); success(); this.rafraichir(); },
      error: () => { this.saving.set(false); echec(); this.error.set('Impossible d’enregistrer cette modification.'); },
    });
  }
}
