import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PassageNarratif } from '../common/passage-narratif.model';
import { Personnage } from '../common/personnage.model';
import { PassageForm } from './passage-form';
import { QuillModule } from 'ngx-quill';
import { groupesPassages, htmlResume } from './groupes-passages';
import { PassageVue } from './passage-vue';
import { imageNarrativeValide } from './image-narrative';

@Component({
  selector: 'app-passages-editor',
  imports: [FormsModule, QuillModule, PassageForm, PassageVue],
  styles: [`textarea { display: block; width: 100%; min-height: 18rem; padding: .85rem; box-sizing: border-box; resize: vertical; border: 1px solid var(--mat-sys-outline); border-radius: .5rem; background: var(--mat-sys-surface-container-lowest); color: var(--mat-sys-on-surface); line-height: 1.65; }`],
  template: `
    <section class="flex flex-col gap-4" [attr.aria-label]="presentation() ? 'Blocs de présentation' : 'Dialogues et descriptions de la scène'">
      @if (!presentation()) {
        <h3>Récit de la scène</h3><p>Chaque groupe de textes consécutifs forme un résumé que vous pouvez réécrire. Les dialogues et descriptions séparent les résumés.</p>
      }
      @if (erreurImage()) { <p role="alert">{{ erreurImage() }}</p> }
      @if (lectureImage()) { <p role="status">Lecture de l’image…</p> }
      @for (groupe of groupes(); track groupe[0].id) {
        <section class="flex flex-col gap-3" [class.groupe-dialogues]="groupe[0].type === 'DIALOGUE'">
        @for (p of groupe; track p.id) {
        @let i = passages().indexOf(p);
        @if (p.texteLibre) {
          <label [id]="'resume-' + p.id">{{ presentation() ? 'Texte' : 'Résumé' }} {{ i + 1 }}</label>
          <quill-editor [ngModel]="htmlResume(p)" (ngModelChange)="modifierRiche(i, $event)" [ngModelOptions]="{standalone:true}"
            [modules]="presentation() ? modulesPresentation : modulesResume" format="html" theme="snow" [readOnly]="disabled()" [attr.aria-labelledby]="'resume-' + p.id" [styles]="{ minHeight: '360px' }" />
        } @else {
          <app-passage-vue [groupe]="p.type === 'DIALOGUE'" [passage]="p" [personnages]="personnages()" [presentation]="presentation()" />
        }
        @if (!p.texteLibre && edition() === p.id) {
          <label>{{ presentation() ? 'Légende facultative' : 'Texte du passage' }}<textarea class="w-full" [ngModel]="p.texte" (ngModelChange)="modifier(i, $event)" [ngModelOptions]="{standalone:true}" maxlength="10000" rows="10" [disabled]="disabled()"></textarea></label>
        }
        <div class="flex flex-wrap gap-3">
          @if (!p.texteLibre) {
            <button type="button" [disabled]="disabled()" (click)="edition.set(edition() === p.id ? null : p.id)">{{ edition() === p.id ? 'Terminer' : presentation() ? 'Modifier la légende' : 'Modifier le texte' }}</button>
          }
          @if (presentation() && !p.texteLibre) {
            <label>Remplacer l’image <input #remplacement type="file" accept="image/png,image/jpeg,image/webp" [disabled]="disabled() || lectureImage()" (change)="chargerImage($event, p.id); remplacement.value = ''" /></label>
          }
          <button type="button" [disabled]="disabled() || lectureImage() || i === 0" (click)="deplacer(i, -1)" aria-label="Monter le passage">↑</button>
          <button type="button" [disabled]="disabled() || lectureImage() || i === passages().length - 1" (click)="deplacer(i, 1)" aria-label="Descendre le passage">↓</button>
          <button type="button" [disabled]="disabled() || lectureImage()" (click)="retirer(i)">Retirer le passage</button>
        </div>
        }
        </section>
      }
      <button type="button" class="bouton" [disabled]="disabled() || lectureImage()" (click)="ajouterResume()">{{ presentation() ? 'Ajouter un texte' : 'Ajouter un résumé à la suite' }}</button>
      @if (presentation()) {
        <label>Ajouter une image (PNG, JPEG ou WebP, 5 Mo maximum)
          <input #fichier type="file" accept="image/png,image/jpeg,image/webp" [disabled]="disabled() || lectureImage()" (change)="chargerImage($event); fichier.value = ''" />
        </label>
      } @else {
        <app-passage-form [aventureId]="aventureId()" (personnageCree)="personnageCree.emit($event)" [personnages]="personnages()" [disabled]="disabled()" [resetVersion]="version()" (passageAjoute)="ajouter($event)" />
      }
    </section>
  `,
})
export class PassagesEditor {
  readonly htmlResume = htmlResume;
  modulesResume = { toolbar: [['bold', 'italic', 'underline'], [{ list: 'ordered' }, { list: 'bullet' }], ['link', 'image'], ['clean']] };
  modulesPresentation = { toolbar: [['bold', 'italic', 'underline'], [{ list: 'ordered' }, { list: 'bullet' }], ['link'], ['clean']] };
  presentation = input(false);
  lectureImage = signal(false);
  erreurImage = signal('');
  lectureImageChange = output<boolean>();
  groupes = computed(() => groupesPassages(this.passages()));
  ajouterResume() {
    const p: PassageNarratif = { id: crypto.randomUUID(), type: 'DESCRIPTION', texteLibre: true, texteRiche: true, texte: '' };
    this.passagesChange.emit([...this.passages(), p]);
  }
  modifierRiche(i: number, texte: string | null) {
    this.passagesChange.emit(this.passages().map((p, index) => index === i ? { ...p, texte: texte ?? '', texteRiche: true } : p));
  }
  chargerImage(event: Event, id?: string) {
    const fichier = (event.target as HTMLInputElement).files?.[0];
    if (!fichier || this.disabled() || this.lectureImage() || !this.presentation()) return;
    this.erreurImage.set('');
    if (!imageNarrativeValide(fichier)) {
      this.erreurImage.set('Choisissez une image PNG, JPEG ou WebP de 5 Mo maximum.');
      return;
    }
    this.lectureImage.set(true); this.lectureImageChange.emit(true);
    const terminer = () => { this.lectureImage.set(false); this.lectureImageChange.emit(false); };
    const lecteur = new FileReader();
    lecteur.onload = () => {
      const image = String(lecteur.result);
      if (id) {
        this.passagesChange.emit(this.passages().map(p => p.id === id ? { ...p, image } : p));
      } else {
        this.ajouter({ id: crypto.randomUUID(), type: 'DESCRIPTION', texte: '', image });
      }
      terminer();
    };
    lecteur.onerror = () => { this.erreurImage.set('Impossible de lire cette image.'); terminer(); };
    lecteur.onabort = terminer;
    lecteur.readAsDataURL(fichier);
  }
  aventureId = input('');
  personnageCree = output<Personnage>();
  passages = input<PassageNarratif[]>([]);
  personnages = input<readonly Personnage[]>([]);
  disabled = input(false);
  passagesChange = output<PassageNarratif[]>();
  edition = signal<string | null>(null); version = signal(0);
  ajouter(passage: PassageNarratif) { this.passagesChange.emit([...this.passages(), passage]); this.version.update(v => v + 1); }
  modifier(i: number, texte: string) { this.passagesChange.emit(this.passages().map((p, index) => index === i ? { ...p, texte } : p)); }
  retirer(i: number) { this.passagesChange.emit(this.passages().filter((_, index) => index !== i)); }
  deplacer(i: number, delta: number) {
    const passages = [...this.passages()];
    [passages[i], passages[i + delta]] = [passages[i + delta], passages[i]];
    this.passagesChange.emit(passages);
  }
}
