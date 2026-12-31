import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { forkJoin } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AventureStore } from '../aventures/aventure.store';
import { CategorieEncyclopedique, ResumeArticle } from '../common/encyclopedie.model';
import { UniversService } from './univers.service';
import { EncyclopedieService } from './encyclopedie.service';

@Component({
  selector: 'app-encyclopedie-page',
  imports: [RouterLink, FormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './encyclopedie-page.html',
})
export class EncyclopediePage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(EncyclopedieService);
  private readonly universService = inject(UniversService);
  private readonly destroyRef = inject(DestroyRef);
  readonly universId: string = this.route.snapshot.params['id'];
  readonly titreUnivers = signal('');
  readonly categories = signal<CategorieEncyclopedique[]>([]);
  readonly articles = signal<ResumeArticle[]>([]);
  readonly charge = signal(false);
  readonly sauvegarde = signal(false);
  readonly erreur = signal('');
  readonly categorieEditee = signal<string | null>(null);
  readonly nomCategorie = signal('');
  readonly titreArticle = signal('');
  readonly categorieArticle = signal('');

  constructor() {
    inject(AventureStore).resetSelected();
    this.charger();
  }

  charger() {
    this.charge.set(false);
    this.erreur.set('');
    forkJoin({
      univers: this.universService.consulter(this.universId),
      categories: this.service.categories(this.universId),
      articles: this.service.articles(this.universId),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ univers, categories, articles }) => {
        this.titreUnivers.set(univers.nom);
        this.categories.set(categories);
        this.articles.set(articles);
        if (!categories.some(c => c.id === this.categorieArticle())) this.categorieArticle.set(categories[0]?.id ?? '');
        this.charge.set(true);
      },
      error: () => { this.erreur.set('Impossible de charger l’encyclopédie.'); this.charge.set(true); },
    });
  }

  articlesCategorie(id: string) { return this.articles().filter(a => a.categorieId === id); }

  editerCategorie(c: CategorieEncyclopedique) {
    this.categorieEditee.set(c.id);
    this.nomCategorie.set(c.nom);
  }
  annulerCategorie() {
    this.categorieEditee.set(null);
    this.nomCategorie.set('');
  }
  enregistrerCategorie() {
    const nom = this.nomCategorie().trim();
    if (!nom || nom.length > 255 || this.sauvegarde() || !this.charge()) return;
    this.sauvegarde.set(true);
    this.erreur.set('');
    const id = this.categorieEditee();
    const demande = id ? this.service.modifierCategorie(this.universId, id, nom) : this.service.creerCategorie(this.universId, nom);
    demande.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: categorie => {
        this.categories.update(liste => [...liste.filter(c => c.id !== categorie.id), categorie].sort((a, b) => a.nom.localeCompare(b.nom)));
        if (!this.categorieArticle()) this.categorieArticle.set(categorie.id);
        this.annulerCategorie();
        this.sauvegarde.set(false);
      },
      error: () => { this.erreur.set('Impossible d’enregistrer la catégorie. Vérifiez notamment que son nom est unique.'); this.sauvegarde.set(false); },
    });
  }

  creerArticle() {
    const titre = this.titreArticle().trim();
    const categorieId = this.categorieArticle();
    if (!titre || titre.length > 255 || !this.categories().some(c => c.id === categorieId) || this.sauvegarde() || !this.charge()) return;
    this.sauvegarde.set(true);
    this.erreur.set('');
    this.service.creerArticle(this.universId, { titre, categorieId, blocs: [] }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: article => {
        this.titreArticle.set('');
        this.sauvegarde.set(false);
        this.router.navigate(['/univers', this.universId, 'encyclopedie', 'articles', article.id]);
      },
      error: () => { this.erreur.set('Impossible de créer l’article.'); this.sauvegarde.set(false); },
    });
  }
}
