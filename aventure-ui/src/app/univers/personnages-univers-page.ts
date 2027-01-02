import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AventureStore } from '../aventures/aventure.store';
import { IdentiteNarrative, ResumeIdentiteNarrative } from '../common/identite-narrative.model';
import { PassageNarratif } from '../common/passage-narratif.model';
import { PassagesEditor } from '../narration/passages-editor';
import { PassagesVue } from '../narration/passages-vue';
import { imageNarrativeValide } from '../narration/image-narrative';
import { erreurDocument, versBlocs, versPassages } from './document-univers';
import { PersonnagesUniversService } from './personnages-univers.service';

@Component({
  selector: 'app-personnages-univers-page',
  imports: [RouterLink, FormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, PassagesEditor, PassagesVue],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './personnages-univers-page.html',
})
export class PersonnagesUniversPage {
  private readonly service = inject(PersonnagesUniversService);
  private readonly destroyRef = inject(DestroyRef);
  readonly universId: string = inject(ActivatedRoute).snapshot.params['id'];
  readonly personnages = signal<ResumeIdentiteNarrative[]>([]);
  readonly selection = signal<IdentiteNarrative | null>(null);
  readonly description = computed(() => versPassages(this.selection()?.description ?? []));
  readonly biographie = computed(() => versPassages(this.selection()?.biographie ?? []));
  readonly edition = signal(false);
  readonly idEdite = signal<string | null>(null);
  readonly nom = signal('');
  readonly portrait = signal<string | null>(null);
  readonly brouillonDescription = signal<PassageNarratif[]>([]);
  readonly brouillonBiographie = signal<PassageNarratif[]>([]);
  readonly occupe = signal(false);
  readonly charge = signal(false);
  readonly lecturePortrait = signal(false);
  readonly lectureDescription = signal(false);
  readonly lectureBiographie = signal(false);
  readonly lectureImage = computed(() => this.lecturePortrait() || this.lectureDescription() || this.lectureBiographie());
  readonly erreur = signal('');
  readonly confirmation = signal(false);

  constructor() {
    inject(AventureStore).resetSelected();
    this.charger();
  }

  charger() {
    this.occupe.set(true);
    this.erreur.set('');
    this.service.lister(this.universId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: personnages => { this.personnages.set(personnages); this.charge.set(true); this.occupe.set(false); },
      error: () => { this.erreur.set('Impossible de charger les personnages.'); this.occupe.set(false); },
    });
  }

  consulter(id: string) {
    if (this.occupe() || this.edition()) return;
    this.occupe.set(true);
    this.erreur.set('');
    this.confirmation.set(false);
    this.service.consulter(this.universId, id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: p => { this.selection.set(p); this.occupe.set(false); },
      error: () => { this.erreur.set('Impossible de consulter ce personnage.'); this.occupe.set(false); },
    });
  }

  creer() {
    this.preparer(null);
  }

  editer() {
    const p = this.selection();
    if (p) this.preparer(p);
  }

  private preparer(p: IdentiteNarrative | null) {
    if (this.occupe() || this.edition()) return;
    this.idEdite.set(p?.id ?? null);
    this.nom.set(p?.nom ?? '');
    this.portrait.set(p?.portrait ?? null);
    this.brouillonDescription.set(versPassages(p?.description ?? []));
    this.brouillonBiographie.set(versPassages(p?.biographie ?? []));
    this.erreur.set('');
    this.confirmation.set(false);
    this.edition.set(true);
  }

  chargerPortrait(event: Event) {
    const input = event.target as HTMLInputElement;
    const fichier = input.files?.[0];
    input.value = '';
    if (!fichier || !this.edition() || this.occupe() || this.lectureImage()) return;
    this.erreur.set('');
    if (!imageNarrativeValide(fichier)) {
      this.erreur.set('Choisissez une image PNG, JPEG ou WebP de 5 Mo maximum.');
      return;
    }
    const lecteur = new FileReader();
    this.lecturePortrait.set(true);
    lecteur.onload = () => { this.portrait.set(String(lecteur.result)); this.lecturePortrait.set(false); };
    lecteur.onerror = () => { this.erreur.set('Impossible de lire le portrait.'); this.lecturePortrait.set(false); };
    lecteur.onabort = () => this.lecturePortrait.set(false);
    this.destroyRef.onDestroy(() => { if (lecteur.readyState === FileReader.LOADING) lecteur.abort(); });
    lecteur.readAsDataURL(fichier);
  }

  annuler() {
    if (this.occupe() || this.lectureImage()) return;
    this.fermerEdition();
  }

  private fermerEdition() {
    this.edition.set(false);
    this.erreur.set('');
    this.brouillonDescription.set([]);
    this.brouillonBiographie.set([]);
    this.portrait.set(null);
  }

  enregistrer() {
    if (!this.edition() || this.occupe() || this.lectureImage()) return;
    const nom = this.nom().trim();
    const description = versBlocs(this.brouillonDescription());
    const biographie = versBlocs(this.brouillonBiographie());
    const erreur = erreurDocument(description) || erreurDocument(biographie);
    if (!nom || nom.length > 255 || erreur) {
      this.erreur.set(erreur || 'Vérifiez le nom du personnage.');
      return;
    }
    const saisie = { nom, portrait: this.portrait(), description, biographie };
    const id = this.idEdite();
    this.occupe.set(true);
    this.erreur.set('');
    const demande = id ? this.service.modifier(this.universId, id, saisie) : this.service.creer(this.universId, saisie);
    demande.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: p => { this.selection.set(p); this.fermerEdition(); this.charger(); },
      error: () => { this.erreur.set('Impossible d’enregistrer le personnage. Vos modifications sont conservées.'); this.occupe.set(false); },
    });
  }

  retirer() {
    const p = this.selection();
    if (!p || !this.confirmation() || this.occupe() || this.edition()) return;
    this.occupe.set(true);
    this.erreur.set('');
    this.service.retirer(this.universId, p.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.selection.set(null); this.confirmation.set(false); this.charger(); },
      error: () => { this.erreur.set('Impossible de retirer le personnage.'); this.occupe.set(false); },
    });
  }
}
