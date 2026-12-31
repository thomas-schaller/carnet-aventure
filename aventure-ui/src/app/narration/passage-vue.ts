import { Component, computed, input } from '@angular/core';
import { PassageNarratif } from '../common/passage-narratif.model';
import { Personnage } from '../common/personnage.model';

@Component({
  selector: 'app-passage-vue',
  template: `
    @if (passage().type === 'DIALOGUE') {
      <figure class="dialogue" [class.dans-groupe]="groupe()" [style.border-color]="personnage()?.couleur || null">
        <div class="portrait">
          @if (personnage()?.image; as image) {
            <img [src]="image" [alt]="'Portrait de ' + (passage().nom || 'Inconnu')"
              [style.object-position]="position()" [style.transform-origin]="position()"
              [style.transform]="'scale(' + (personnage()?.imageCadrage?.zoom ?? 1) + ')'" />
          } @else { <span aria-label="Portrait non renseigné">?</span> }
        </div>
        <div class="paroles"><figcaption [style.color]="personnage()?.couleur || null">{{ passage().nom || 'Inconnu' }}</figcaption>
          <blockquote>« - {{ passage().texte }} »</blockquote>
        </div>
      </figure>
    } @else if (passage().texteLibre) {
      @if (passage().texteRiche) {
        <div class="texte-libre ql-editor" [innerHTML]="passage().texte"></div>
      } @else { <p class="texte-libre">{{ passage().texte }}</p> }
    } @else {
      <figure class="description">
        @if (!presentation()) { <figcaption>Description</figcaption> }
        @if (passage().texte) { <p>{{ passage().texte }}</p> }
        @if (passage().image; as image) { <img [src]="image" [alt]="presentation() ? (passage().texte || 'Illustration de l’univers') : 'Illustration de la description'" loading="lazy" /> }
      </figure>
    }
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    figure { margin: 0; padding: 1rem; border-radius: .7rem; }
    .dialogue { display: flex; gap: 1rem; border-inline-start: 4px solid var(--mat-sys-outline); background: var(--mat-sys-surface-container-low); }
    .dans-groupe { border-inline-start: 0; border-radius: 0; }
    .portrait { flex: 0 0 3.5rem; height: 3.5rem; border-radius: 50%; overflow: hidden; background: var(--mat-sys-surface-container-high); display: grid; place-items: center; }
    .portrait img { width: 100%; height: 100%; object-fit: cover; }
    .paroles { min-width: 0; }
    figcaption { font-size: .85rem; font-weight: 600; margin-bottom: .4rem; }
    .texte-libre { padding: 1rem 0; }
    blockquote, p { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
    .description { background: var(--mat-sys-surface-container); border: 1px solid var(--mat-sys-outline-variant); }
    .description p { font-family: Georgia, serif; font-style: italic; line-height: 1.7; }
    .description img { margin-top: 1rem; max-width: 100%; max-height: 28rem; object-fit: contain; border-radius: .5rem; }
  `],
})
export class PassageVue {
  groupe = input(false);
  presentation = input(false);
  passage = input.required<PassageNarratif>();
  personnages = input<readonly Personnage[]>([]);
  personnage = computed(() => this.personnages().find(p => p.id === this.passage().personnageId));
  position = computed(() => `${this.personnage()?.imageCadrage?.x ?? 50}% ${this.personnage()?.imageCadrage?.y ?? 50}%`);
}
