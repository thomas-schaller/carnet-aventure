import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PassagesEditor } from '../narration/passages-editor';
import { PassagesVue } from '../narration/passages-vue';
import { AventureStore } from '../aventures/aventure.store';
import { PassageNarratif } from '../common/passage-narratif.model';
import { Univers } from '../common/univers.model';
import { UniversService } from './univers.service';
import { versPassages, versBlocs, erreurDocument } from './document-univers';



@Component({
  selector: 'app-presentation-univers',
  imports: [RouterLink, MatButtonModule, PassagesEditor, PassagesVue],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './presentation-univers.html',
})
export class PresentationUnivers {
  private readonly service = inject(UniversService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly univers = signal<Univers | null>(null);
  readonly passages = computed(() => versPassages(this.univers()?.presentation ?? []));
  readonly brouillon = signal<PassageNarratif[]>([]);
  readonly edition = signal(false);
  readonly charge = signal(false);
  readonly sauvegarde = signal(false);
  readonly lectureImage = signal(false);
  readonly erreur = signal('');
  readonly retourAventure = inject(AventureStore).selectedAventure()?.id;
  private readonly id = this.route.snapshot.params['id'];

  constructor() {
    inject(AventureStore).resetSelected();
    this.charger();
  }

  charger() {
    this.charge.set(false);
    this.erreur.set('');
    this.service.consulter(this.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: univers => { this.univers.set(univers); this.charge.set(true); },
      error: () => { this.erreur.set('Impossible de charger la présentation.'); this.charge.set(true); },
    });
  }

  editer() {
    this.erreur.set('');
    this.brouillon.set(this.passages().map(p => ({ ...p })));
    this.edition.set(true);
  }

  annuler() {
    if (this.sauvegarde() || this.lectureImage()) return;
    this.edition.set(false);
    this.brouillon.set([]);
    this.erreur.set('');
  }

  enregistrer() {
    if (!this.univers() || !this.edition() || this.sauvegarde() || this.lectureImage()) return;
    this.erreur.set('');
    const blocs = versBlocs(this.brouillon());
    const erreur = erreurDocument(blocs);
    if (erreur) { this.erreur.set(erreur); return; }
    this.sauvegarde.set(true);
    this.service.modifierPresentation(this.id, blocs).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: univers => { this.univers.set(univers); this.sauvegarde.set(false); this.annuler(); },
      error: () => {
        this.sauvegarde.set(false);
        this.erreur.set('Impossible d’enregistrer la présentation. Vérifiez le contenu et la taille des images. Vos modifications sont conservées.');
      },
    });
  }
}
