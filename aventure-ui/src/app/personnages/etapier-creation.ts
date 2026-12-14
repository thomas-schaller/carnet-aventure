import { Component, computed, input, output } from '@angular/core';
import { EtapeCreation } from './gestion-personnage-api';
import { aplatirEtapes } from './creation-guidee';

@Component({
  selector: 'app-etapier-creation',
  styles: [`
    ol { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: .5rem; }
    button { border: 1px solid var(--mat-sys-outline-variant); border-radius: .75rem; padding: .5rem .75rem; text-align: left; }
    button:disabled { opacity: .65; }
    .courante { background: var(--mat-sys-secondary-container); color: var(--mat-sys-on-secondary-container); border-color: var(--mat-sys-primary); }
    .numero { display: inline-flex; align-items: center; justify-content: center; width: 1.5rem; height: 1.5rem; border-radius: 50%; background: var(--mat-sys-surface-container-high); margin-right: .4rem; }
    .sous-etapes { margin-top: .75rem; font-size: .875rem; }
  `],
  template: `<nav aria-label="Étapes de création du personnage">
    <p class="mb-2 font-semibold" role="status">Étape {{ index() + 1 }} sur {{ steps().length }} : {{ groupe()?.label }}</p>
    <ol>
      @for (step of steps(); track step.id; let i = $index) {
        <li><button type="button" [class.courante]="step.id === groupe()?.id"
          [attr.aria-label]="step.label"
          [disabled]="disabled() || !cible(step)" (click)="selectStep.emit(cible(step)!)">
          <span class="numero">{{ i + 1 }}</span>{{ step.label }}
        </button></li>
      }
    </ol>
    <p class="mt-3 text-sm"><span aria-current="step">{{ courante()?.label }}</span></p>
    @if (sousEtapes().length > 1) {
      <label class="mt-2 block text-sm">Choix dans cette étape
        <select class="mt-1 block w-full rounded border border-theme p-2" [value]="current()" [disabled]="disabled()" (change)="selectStep.emit($any($event.target).value)">
          @for (step of sousEtapes(); track step.id) { <option [value]="step.id">{{ step.label }}</option> }
        </select>
      </label>
    }
  </nav>`,
})
export class EtapierCreation {
  steps = input.required<EtapeCreation[]>(); current = input(''); actionable = input<string[]>([]); disabled = input(false);
  selectStep = output<string>();
  index = computed(() => Math.max(0, this.steps().findIndex(s => aplatirEtapes([s]).some(e => e.id === this.current()))));
  groupe = computed<EtapeCreation | undefined>(() => this.steps()[this.index()]);
  courante = computed(() => aplatirEtapes(this.steps()).find(s => s.id === this.current()));
  sousEtapes = computed(() => aplatirEtapes(this.groupe()?.substeps ?? []).filter(s => this.actionable().includes(s.id)));
  cible(step: EtapeCreation) { return aplatirEtapes([step]).find(s => this.actionable().includes(s.id))?.id; }
}
