import { Component, computed, input } from '@angular/core';
import { PassageNarratif } from '../common/passage-narratif.model';
import { Personnage } from '../common/personnage.model';
import { PassageVue } from './passage-vue';
import { groupesPassages } from './groupes-passages';

@Component({
  selector: 'app-passages-vue',
  imports: [PassageVue],
  template: `
    @for (groupe of groupes(); track groupe[0].id) {
      <section [class.groupe-dialogues]="groupe[0].type === 'DIALOGUE'" [attr.aria-label]="groupe[0].type === 'DIALOGUE' ? 'Échange de dialogues' : null">
        @for (p of groupe; track p.id) {
          <app-passage-vue [passage]="p" [personnages]="personnages()" [groupe]="p.type === 'DIALOGUE'" [presentation]="presentation()" />
        }
      </section>
    }
  `,
  styles: [':host { display: flex; flex-direction: column; gap: 1.25rem; }'],
})
export class PassagesVue {
  presentation = input(false);
  passages = input<readonly PassageNarratif[]>([]);
  personnages = input<readonly Personnage[]>([]);
  groupes = computed(() => groupesPassages(this.passages()));
}
