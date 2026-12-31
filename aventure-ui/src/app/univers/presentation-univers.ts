import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PassagesEditor } from '../narration/passages-editor';
import { PassagesVue } from '../narration/passages-vue';
import { AventureStore } from '../aventures/aventure.store';
import { PassageNarratif } from '../common/passage-narratif.model';
import { BlocPresentation, Univers } from '../common/univers.model';
import { UniversService } from './univers.service';

function versPassages(blocs: BlocPresentation[]): PassageNarratif[] {
  return blocs.map(b => ({
    id: b.id, type: 'DESCRIPTION', texte: b.texte, image: b.image,
    texteLibre: b.type === 'TEXTE', texteRiche: b.type === 'TEXTE',
  }));
}

function versBlocs(passages: PassageNarratif[]): BlocPresentation[] {
  return passages.map(p => ({ id: p.id, type: p.texteLibre ? 'TEXTE' : 'IMAGE', texte: p.texte, image: p.image ?? null }));
}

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
    if (blocs.length > 100 || blocs.reduce((n, b) => n + b.texte.length + (b.image?.length ?? 0), 0) > 10_000_000) {
      this.erreur.set('La présentation est trop volumineuse (100 blocs et 10 millions de caractères maximum).');
      return;
    }
    for (const bloc of blocs) {
      if (bloc.type === 'TEXTE') {
        const fragment = document.createElement('template');
        fragment.innerHTML = bloc.texte;
        if (fragment.content.querySelector('img, video, audio, iframe, object, embed, svg, picture, source')) {
          this.erreur.set('Ajoutez les illustrations dans des blocs image séparés.');
          return;
        }
        if (!fragment.content.textContent?.trim() || bloc.texte.length > 1_000_000) {
          this.erreur.set('Chaque bloc texte doit être non vide et contenir au maximum 1 000 000 caractères.');
          return;
        }
      } else if (!bloc.image || bloc.texte.length > 10000) {
        this.erreur.set('Chaque illustration doit contenir une image et une légende de 10 000 caractères maximum.');
        return;
      }
    }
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
