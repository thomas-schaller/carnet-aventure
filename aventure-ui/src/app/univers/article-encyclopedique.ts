import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, switchMap } from 'rxjs';
import { AventureStore } from '../aventures/aventure.store';
import { ArticleEncyclopedique as Article, CategorieEncyclopedique } from '../common/encyclopedie.model';
import { PassageNarratif } from '../common/passage-narratif.model';
import { PassagesEditor } from '../narration/passages-editor';
import { PassagesVue } from '../narration/passages-vue';
import { erreurDocument, versBlocs, versPassages } from './document-univers';
import { EncyclopedieService } from './encyclopedie.service';

@Component({
  selector: 'app-article-encyclopedique',
  imports: [RouterLink, FormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, PassagesEditor, PassagesVue],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './article-encyclopedique.html',
})
export class ArticleEncyclopediquePage {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(EncyclopedieService);
  private readonly destroyRef = inject(DestroyRef);
  readonly universId = signal('');
  readonly article = signal<Article | null>(null);
  readonly categories = signal<CategorieEncyclopedique[]>([]);
  readonly passages = computed(() => versPassages(this.article()?.blocs ?? []));
  readonly titre = signal('');
  readonly categorieId = signal('');
  readonly brouillon = signal<PassageNarratif[]>([]);
  readonly edition = signal(false);
  readonly charge = signal(false);
  readonly sauvegarde = signal(false);
  readonly lectureImage = signal(false);
  readonly erreur = signal('');
  readonly lien = computed(() => this.article() ? '/univers/' + this.universId() + '/encyclopedie/articles/' + this.article()!.id : '');

  constructor() {
    inject(AventureStore).resetSelected();
    // Les liens documentaires peuvent naviguer vers un autre article sur cette même route.
    this.route.paramMap.pipe(switchMap(params => {
      const univers = params.get('id')!;
      const article = params.get('articleId')!;
      this.universId.set(univers);
      this.article.set(null);
      this.charge.set(false);
      this.edition.set(false);
      this.sauvegarde.set(false);
      this.lectureImage.set(false);
      this.erreur.set('');
      return forkJoin({
        article: this.service.consulterArticle(univers, article),
        categories: this.service.categories(univers),
      });
    }), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ article, categories }) => { this.article.set(article); this.categories.set(categories); this.charge.set(true); },
      error: () => { this.erreur.set('Impossible de charger l’article.'); this.charge.set(true); },
    });
  }

  editer() {
    const article = this.article();
    if (!article) return;
    this.titre.set(article.titre);
    this.categorieId.set(article.categorieId);
    this.brouillon.set(this.passages().map(p => ({ ...p })));
    this.erreur.set('');
    this.edition.set(true);
  }

  annuler() {
    if (this.sauvegarde() || this.lectureImage()) return;
    this.edition.set(false);
    this.brouillon.set([]);
    this.erreur.set('');
  }

  enregistrer() {
    const article = this.article();
    if (!article || !this.edition() || this.sauvegarde() || this.lectureImage()) return;
    const titre = this.titre().trim();
    const categorieId = this.categorieId();
    if (!titre || titre.length > 255 || !this.categories().some(c => c.id === categorieId)) {
      this.erreur.set('Un titre et une catégorie sont obligatoires.'); return;
    }
    const blocs = versBlocs(this.brouillon());
    const erreur = erreurDocument(blocs);
    if (erreur) { this.erreur.set(erreur); return; }
    this.erreur.set('');
    this.sauvegarde.set(true);
    this.service.modifierArticle(article.universId, article.id, { titre, categorieId, blocs }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: sauvegarde => {
        if (this.article()?.id !== article.id) return;
        this.article.set(sauvegarde); this.sauvegarde.set(false); this.annuler();
      },
      error: () => {
        if (this.article()?.id !== article.id) return;
        this.sauvegarde.set(false); this.erreur.set('Impossible d’enregistrer l’article. Vos modifications sont conservées.');
      },
    });
  }
}
