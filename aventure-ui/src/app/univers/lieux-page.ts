import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AventureStore } from '../aventures/aventure.store';
import { Lieu, ResumeLieu } from '../common/lieu.model';
import { PassageNarratif } from '../common/passage-narratif.model';
import { PassagesEditor } from '../narration/passages-editor';
import { PassagesVue } from '../narration/passages-vue';
import { erreurDocument, versBlocs, versPassages } from './document-univers';
import { arbreLieux, parentsPossibles } from './arbre-lieux';
import { LieuxService } from './lieux.service';

@Component({
  selector: 'app-lieux-page',
  imports: [RouterLink, FormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, PassagesEditor, PassagesVue],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lieux-page.html',
})
export class LieuxPage {
  private readonly service = inject(LieuxService);
  private readonly destroyRef = inject(DestroyRef);
  readonly universId: string = inject(ActivatedRoute).snapshot.params['id'];
  readonly lieux = signal<ResumeLieu[]>([]);
  readonly arbre = computed(() => arbreLieux(this.lieux()));
  readonly selection = signal<Lieu | null>(null);
  readonly passages = computed(() => versPassages(this.selection()?.blocs ?? []));
  readonly edition = signal(false);
  readonly idEdite = signal<string | null>(null);
  readonly parents = computed(() => parentsPossibles(this.lieux(), this.idEdite()));
  readonly nom = signal('');
  readonly type = signal('');
  readonly parentId = signal<string | null>(null);
  readonly brouillon = signal<PassageNarratif[]>([]);
  readonly occupe = signal(false);
  readonly charge = signal(false);
  readonly lectureImage = signal(false);
  readonly erreur = signal('');
  readonly confirmation = signal(false);
  readonly aDesEnfants = computed(() => this.lieux().some(l => l.parentId === this.selection()?.id));

  constructor() {
    inject(AventureStore).resetSelected();
    this.charger();
  }

  charger() {
    this.occupe.set(true);
    this.service.lister(this.universId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: lieux => { this.lieux.set(lieux); this.charge.set(true); this.occupe.set(false); },
      error: () => { this.erreur.set('Impossible de charger les lieux.'); this.occupe.set(false); },
    });
  }

  consulter(id: string) {
    if (this.occupe() || this.edition()) return;
    this.occupe.set(true);
    this.erreur.set('');
    this.confirmation.set(false);
    this.service.consulter(this.universId, id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: lieu => { this.selection.set(lieu); this.occupe.set(false); },
      error: () => { this.erreur.set('Impossible de consulter le lieu.'); this.occupe.set(false); },
    });
  }

  creer(parent: string | null) {
    this.idEdite.set(null);
    this.nom.set('');
    this.type.set('');
    this.parentId.set(parent);
    this.brouillon.set([]);
    this.erreur.set('');
    this.confirmation.set(false);
    this.edition.set(true);
  }

  editer() {
    const lieu = this.selection();
    if (!lieu) return;
    this.idEdite.set(lieu.id);
    this.nom.set(lieu.nom);
    this.type.set(lieu.type ?? '');
    this.parentId.set(lieu.parentId);
    this.brouillon.set(this.passages().map(p => ({ ...p })));
    this.erreur.set('');
    this.confirmation.set(false);
    this.edition.set(true);
  }

  annuler() {
    this.edition.set(false);
    this.erreur.set('');
    this.brouillon.set([]);
  }

  enregistrer() {
    if (!this.edition() || this.occupe() || this.lectureImage()) return;
    const nom = this.nom().trim();
    const blocs = versBlocs(this.brouillon());
    const erreur = erreurDocument(blocs);
    if (!nom || nom.length > 255 || this.type().trim().length > 255 || erreur) {
      this.erreur.set(erreur || 'Vérifiez le nom et le type du lieu.'); return;
    }
    const saisie = { nom, type: this.type().trim() || null, parentId: this.parentId(), blocs };
    const id = this.idEdite();
    this.occupe.set(true);
    this.erreur.set('');
    const demande = id ? this.service.modifier(this.universId, id, saisie) : this.service.creer(this.universId, saisie);
    demande.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: lieu => { this.selection.set(lieu); this.annuler(); this.charger(); },
      error: () => { this.erreur.set('Impossible d’enregistrer le lieu. Vos modifications sont conservées.'); this.occupe.set(false); },
    });
  }

  retirer() {
    const lieu = this.selection();
    if (!lieu || !this.confirmation() || this.aDesEnfants() || this.occupe()) return;
    this.occupe.set(true);
    this.service.retirer(this.universId, lieu.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.selection.set(null); this.confirmation.set(false); this.charger(); },
      error: () => { this.erreur.set('Impossible de retirer le lieu. Vérifiez ses références.'); this.occupe.set(false); },
    });
  }
}
