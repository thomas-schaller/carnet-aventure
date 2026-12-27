import { KeyValuePipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule, MatCheckboxChange } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { AventureStore } from '../aventures/aventure.store';
import { AventureService } from '../aventures/aventure.service';
import { CadrageImage, Personnage } from '../common/personnage.model';
import { DefinitionSysteme } from '../common/systeme-jeu.model';
import { PersonnageInformations } from './personnage-informations';
import { Communautes } from './communautes';
import { FicheExterneCarnet } from './fiche-externe';
import { PonderationControl } from '../common/ponderation-control';
import { MatDialog } from '@angular/material/dialog';
import { PortraitCadrageDialog } from './portrait-cadrage-dialog';

@Component({
  selector: 'app-personnages',
  styleUrl: './personnages.scss',
  imports: [FicheExterneCarnet, PersonnageInformations, KeyValuePipe, NgTemplateOutlet, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatCheckboxModule, MatButtonModule, MatTabsModule, Communautes, PonderationControl],
  template: `
    <ng-template #cartePersonnage let-personnage let-depuisListe="depuisListe">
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
          @if (!personnage.estJoueur && !depuisListe) {
            <app-ponderation [value]="personnage.ponderation ?? 1" [label]="personnage.name"
              [disabled]="saving() || !personnage.id" (valueChange)="modifierPonderation(personnage, $event)" />
            }
          <mat-checkbox [checked]="!!personnage.estJoueur" [disabled]="saving() || !personnage.id || (!personnage.fiche && !personnage.estJoueur)"
            (change)="modifierType(personnage, $event)">Personnage joueur</mat-checkbox>
          <span class="character-kind">{{ personnage.estJoueur ? 'Joueur' : (personnage.fiche ? 'PNJ avec fiche' : 'PNJ sans fiche') }}</span>
        </div>
        @if (!personnage.fiche) { <p class="text-sm text-muted">Ajoutez une fiche pour pouvoir marquer ce personnage comme joueur.</p> }
        <app-personnage-informations [personnage]="personnage" [aventureId]="store.selectedAventure()!.id"
          [disabled]="saving()" (busyChange)="saving.set($event)" (saved)="rafraichir()" />
        @if (personnage.erreurFiche) { <p role="alert">{{ personnage.erreurFiche }}</p> }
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
        @if (aventureSysteme() && personnage.id) {
          <button matButton [disabled]="saving()" (click)="creationJoueur.set(false); editing.set(personnage)">{{ personnage.referenceFiche ? 'Ouvrir la fiche' : 'Ajouter une fiche' }}</button>
          @if (personnage.referenceFiche) {
            <button matButton [disabled]="saving() || !!personnage.estJoueur" (click)="supprimer(personnage)">Détacher la fiche</button>
            @if (personnage.estJoueur) { <p class="text-sm text-muted">Décochez « Personnage joueur » avant de détacher sa fiche.</p> }
          }
        }
      </article>
    </ng-template>
    @if (store.selectedAventure(); as aventure) {
      <section class="my-6 flex flex-col gap-4 rounded-xl border border-theme p-5">
        <h2 class="text-2xl">Personnages</h2>
        @if (error()) { <p role="alert">{{ error() }}</p> }
        @if (editing(); as personnage) {
          @if (aventure.systemeJeu; as systeme) {
            <app-fiche-externe-carnet [aventureId]="aventure.id" [personnage]="personnage" [systeme]="systeme" [creationJoueur]="creationJoueur()"
              (saved)="rafraichir()" (cancelled)="rafraichir()" />
          }
        } @else {
          <mat-tab-group [selectedIndex]="ongletActif()" (selectedIndexChange)="ongletActif.set($event)" animationDuration="0ms" dynamicHeight>
            @for (groupe of groupesPersonnages(); track groupe.id) {
              <mat-tab [label]="groupe.onglet + ' (' + groupe.personnages.length + ')'">
                <ng-template matTabContent>
                  <section class="flex flex-col gap-3 py-4" [attr.aria-labelledby]="'personnages-' + groupe.id">
                    <h3 class="text-xl font-semibold" [id]="'personnages-' + groupe.id">{{ groupe.titre }} <span class="text-muted">({{ groupe.personnages.length }})</span></h3>
                    @if (groupe.id === 'joueurs') {
                      <form aria-label="Créer un personnage joueur" (submit)="$event.preventDefault(); ajouterJoueur()" class="flex flex-wrap gap-3">
                        <mat-form-field><mat-label>Nom du personnage joueur</mat-label><input matInput [formControl]="nomJoueur" /></mat-form-field>
                        <button type="submit" matButton="filled" [disabled]="saving() || !nomJoueur.value.trim() || !aventure.systemeJeu">Créer un personnage joueur</button>
                      </form>
                      @if (!aventure.systemeJeu) { <p>Choisissez d'abord le système de jeu de l'aventure.</p> }
                    }
                    @if (groupe.id === 'non-joueurs') {
                      <h3 class="text-xl">Ajouter un personnage</h3>
                      <p>Indiquez son nom et, si vous le souhaitez, une description. Le personnage commence non-joueur : ajoutez-lui une fiche pour activer ensuite la case « Personnage joueur ».</p>
                      <form aria-label="Créer un personnage" (submit)="$event.preventDefault(); ajouter()" class="flex flex-wrap gap-3">
                        <mat-form-field><mat-label>Nom du personnage</mat-label><input matInput [formControl]="nom" /></mat-form-field>
                        <mat-form-field><mat-label>Description</mat-label><textarea matInput [formControl]="description"></textarea></mat-form-field>
                        <button type="submit" matButton="filled" [disabled]="saving() || !nom.value.trim()">Ajouter un personnage</button>
                      </form>
                    }
                    @if (groupe.id === 'non-joueurs') {
                      <div role="group" aria-label="Affichage des personnages non-joueurs" class="flex flex-wrap items-center gap-2">
                        <span class="mr-1 text-sm text-muted">Affichage</span>
                        <button matButton type="button" [attr.aria-pressed]="affichagePnj() === 'liste'"
                          [class.view-toggle-active]="affichagePnj() === 'liste'" (click)="affichagePnj.set('liste')">
                          <span class="material-symbols-outlined mr-1 align-middle" aria-hidden="true">format_list_bulleted</span>
                          Liste
                        </button>
                        <button matButton type="button" [attr.aria-pressed]="affichagePnj() === 'cartes'"
                          [class.view-toggle-active]="affichagePnj() === 'cartes'" (click)="affichagePnj.set('cartes')">
                          <span class="material-symbols-outlined mr-1 align-middle" aria-hidden="true">view_agenda</span>
                          Cartes
                        </button>
                      </div>
                    }
                    @if (groupe.id === 'non-joueurs' && affichagePnj() === 'liste') {
                      <ul aria-label="Liste des personnages non-joueurs" class="divide-y border-theme border-y border-theme">
                        @for (personnage of groupe.personnages; track personnage.id ?? $index) {
                          @let cle = personnage.id ?? 'pnj-' + $index;
                          <li>
                            <div class="flex flex-wrap items-center gap-3 py-2">
                              <div class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface">
                                @if (personnage.image) {
                                  <img [src]="personnage.image" [alt]="'Portrait de ' + personnage.name" class="h-full w-full object-cover" loading="lazy"
                                    [style.object-position]="positionImage(personnage)" [style.transform-origin]="positionImage(personnage)"
                                    [style.transform]="'scale(' + (personnage.imageCadrage?.zoom ?? 1) + ')'" />
                                } @else {
                                  <span class="material-symbols-outlined text-muted" aria-hidden="true">person_outline</span>
                                }
                              </div>
                              <div class="min-w-0 flex-1">
                                <h4 class="truncate text-sm font-semibold text-on-surface" [title]="personnage.name">{{ personnage.name }}</h4>
                                <p class="truncate text-xs text-muted" [title]="personnage.description">{{ personnage.description }}</p>
                              </div>
                              <span class="text-xs text-muted">{{ personnage.fiche ? 'Avec fiche' : 'Sans fiche' }}</span>
                              <app-ponderation [value]="personnage.ponderation ?? 1" [label]="personnage.name"
                                [disabled]="saving() || !personnage.id" (valueChange)="modifierPonderation(personnage, $event)" />
                              <button matIconButton type="button" [attr.aria-expanded]="pnjDetailOuvert() === cle"
                                [attr.aria-controls]="pnjDetailOuvert() === cle ? 'pnj-details-' + cle : null"
                                [attr.aria-label]="(pnjDetailOuvert() === cle ? 'Masquer les détails de ' : 'Afficher les détails de ') + personnage.name"
                                (click)="basculerDetailsPnj(cle)">
                                <span class="material-symbols-outlined" aria-hidden="true">{{ pnjDetailOuvert() === cle ? 'expand_less' : 'expand_more' }}</span>
                              </button>
                            </div>
                            @if (pnjDetailOuvert() === cle) {
                              <div [id]="'pnj-details-' + cle" class="pb-3">
                                <ng-container [ngTemplateOutlet]="cartePersonnage" [ngTemplateOutletContext]="{ $implicit: personnage, depuisListe: true }" />
                              </div>
                            }
                          </li>
                        } @empty { <li class="py-5 text-muted">{{ groupe.messageVide }}</li> }
                      </ul>
                    } @else {
                      @for (personnage of groupe.personnages; track personnage.id ?? $index) {
                        <ng-container [ngTemplateOutlet]="cartePersonnage" [ngTemplateOutletContext]="{ $implicit: personnage }" />
                      } @empty { <p class="text-muted">{{ groupe.messageVide }}</p> }
                    }
                  </section>
                </ng-template>
              </mat-tab>
            }
            <mat-tab [label]="'Communautés (' + (aventure.communautes?.length ?? 0) + ')'">
              <ng-template matTabContent><app-communautes [aventure]="aventure" /></ng-template>
            </mat-tab>
          </mat-tab-group>
        }
      </section>
    }
  `,
})
export class Personnages {
  store = inject(AventureStore);
  private service = inject(AventureService);
  private dialog = inject(MatDialog);
  aventureSysteme = computed(() => this.store.selectedAventure()?.systemeJeu);
  definitions = signal<DefinitionSysteme[]>([]);
  definition = computed(() => this.definitions().find(s => s.id === this.store.selectedAventure()?.systemeJeu));
  groupesPersonnages = computed(() => {
    const personnages = this.store.selectedAventure()?.personnages ?? [];
    return [
      { id: 'joueurs', onglet: 'Joueurs', titre: 'Personnages joueurs', personnages: personnages.filter(p => p.estJoueur), messageVide: 'Aucun personnage joueur.' },
      { id: 'non-joueurs', onglet: 'Non-joueurs', titre: 'Personnages non-joueurs', personnages: personnages.filter(p => !p.estJoueur), messageVide: 'Aucun personnage non-joueur.' },
    ];
  });
  affichagePnj = signal<'liste' | 'cartes'>('cartes');
  pnjDetailOuvert = signal<string | null>(null);
  ongletActif = signal(1);
  editing = signal<Personnage | null>(null);
  creationJoueur = signal(false);
  nomJoueur = new FormControl('', { nonNullable: true });
  reprendreCreation = signal(false);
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

  basculerDetailsPnj(cle: string) {
    this.pnjDetailOuvert.update(ouverte => ouverte === cle ? null : cle);
  }

  libelleChoix(id: string) {
    const definition = this.definition();
    return [...(definition?.classes ?? []), ...(definition?.origines ?? []), ...(definition?.cultures ?? []), ...(definition?.vocations ?? [])]
      .find(choix => choix.id === id)?.libelle ?? id;
  }

  rafraichir() { this.editing.set(null); this.creationJoueur.set(false); this.store.loadAll(); }

  async modifierImage(personnage: Personnage, event: Event) {
    const input = event.target as HTMLInputElement;
    const fichier = input.files?.[0];
    const aventure = this.store.selectedAventure();
    input.value = '';
    if (!fichier || !aventure || !personnage.id || this.saving()) return;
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

  ajouterJoueur() {
    const aventure = this.store.selectedAventure();
    const name = this.nomJoueur.value.trim();
    if (!aventure?.systemeJeu || !name || this.saving()) return;
    this.error.set('');
    this.nomJoueur.reset();
    this.ongletActif.set(0);
    this.creationJoueur.set(true);
    // Le personnage n'est persisté qu'au moment où la fiche est rattachée.
    this.editing.set({ name, description: '', historique: '', inventaire: [], estJoueur: false });
  }

  ajouter() {
    const aventure = this.store.selectedAventure();
    if (!aventure || !this.nom.value.trim() || this.saving()) return;
    this.executer(this.service.addPersonnage(aventure.id, {
      name: this.nom.value.trim(), description: this.description.value, historique: '', inventaire: [], estJoueur: false,
    }), () => { this.nom.reset(); this.description.reset(); this.ongletActif.set(1); });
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
