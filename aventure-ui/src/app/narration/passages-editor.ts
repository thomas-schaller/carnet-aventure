import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PassageNarratif } from '../common/passage-narratif.model';
import { Personnage } from '../common/personnage.model';
import { PassageForm } from './passage-form';
import { QuillModule } from 'ngx-quill';
import { groupesPassages, htmlResume } from './groupes-passages';
import { PassageVue } from './passage-vue';

@Component({
  selector: 'app-passages-editor',
  imports: [FormsModule, QuillModule, PassageForm, PassageVue],
  styles: [`textarea { display: block; width: 100%; min-height: 18rem; padding: .85rem; box-sizing: border-box; resize: vertical; border: 1px solid var(--mat-sys-outline); border-radius: .5rem; background: var(--mat-sys-surface-container-lowest); color: var(--mat-sys-on-surface); line-height: 1.65; }`],
  template: `
    <section class="flex flex-col gap-4" aria-label="Dialogues et descriptions de la scène">
      <h3>Récit de la scène</h3><p>Chaque groupe de textes consécutifs forme un résumé que vous pouvez réécrire. Les dialogues et descriptions séparent les résumés.</p>
      @for (groupe of groupes(); track groupe[0].id) {
        <section class="flex flex-col gap-3" [class.groupe-dialogues]="groupe[0].type === 'DIALOGUE'">
        @for (p of groupe; track p.id) {
        @let i = passages().indexOf(p);
        @if (p.texteLibre) {
          <label [id]="'resume-' + p.id">Résumé {{ i + 1 }}</label>
          <quill-editor [ngModel]="htmlResume(p)" (ngModelChange)="modifierRiche(i, $event)" [ngModelOptions]="{standalone:true}"
            [modules]="modulesResume" format="html" theme="snow" [readOnly]="disabled()" [attr.aria-labelledby]="'resume-' + p.id" [styles]="{ minHeight: '360px' }" />
        } @else {
          <app-passage-vue [groupe]="p.type === 'DIALOGUE'" [passage]="p" [personnages]="personnages()" />
        }
        @if (!p.texteLibre && edition() === p.id) {
          <label>Texte du passage<textarea class="w-full" [ngModel]="p.texte" (ngModelChange)="modifier(i, $event)" [ngModelOptions]="{standalone:true}" maxlength="10000" rows="10" [disabled]="disabled()"></textarea></label>
        }
        <div class="flex flex-wrap gap-3">
          @if (!p.texteLibre) {
            <button type="button" [disabled]="disabled()" (click)="edition.set(edition() === p.id ? null : p.id)">{{ edition() === p.id ? 'Terminer' : 'Modifier le texte' }}</button>
          }
          <button type="button" [disabled]="disabled() || i === 0" (click)="deplacer(i, -1)" aria-label="Monter le passage">↑</button>
          <button type="button" [disabled]="disabled() || i === passages().length - 1" (click)="deplacer(i, 1)" aria-label="Descendre le passage">↓</button>
          <button type="button" [disabled]="disabled()" (click)="retirer(i)">Retirer le passage</button>
        </div>
        }
        </section>
      }
      <button type="button" class="bouton" [disabled]="disabled()" (click)="ajouterResume()">Ajouter un résumé à la suite</button>
      <app-passage-form [aventureId]="aventureId()" (personnageCree)="personnageCree.emit($event)" [personnages]="personnages()" [disabled]="disabled()" [resetVersion]="version()" (passageAjoute)="ajouter($event)" />
    </section>
  `,
})
export class PassagesEditor {
  readonly htmlResume = htmlResume;
  modulesResume = { toolbar: [['bold', 'italic', 'underline'], [{ list: 'ordered' }, { list: 'bullet' }], ['link', 'image'], ['clean']] };
  groupes = computed(() => groupesPassages(this.passages()));
  ajouterResume() {
    const p: PassageNarratif = { id: crypto.randomUUID(), type: 'DESCRIPTION', texteLibre: true, texteRiche: true, texte: '' };
    this.passagesChange.emit([...this.passages(), p]);
  }
  modifierRiche(i: number, texte: string | null) {
    this.passagesChange.emit(this.passages().map((p, index) => index === i ? { ...p, texte: texte ?? '', texteRiche: true } : p));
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
