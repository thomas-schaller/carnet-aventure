import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-ponderation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="group" [attr.aria-label]="'Pondération de ' + label()"
      class="inline-flex shrink-0 items-center gap-1" title="Pondération dans les tirages de l’oracle">
      <button type="button" class="weight-button" [disabled]="disabled() || value() <= 1"
        [attr.aria-label]="'Réduire la pondération de ' + label()" (click)="changer(-1)">−</button>
      <span class="inline-flex h-4 items-end gap-0.5 px-1" aria-hidden="true">
        @for (niveau of niveaux; track niveau) {
          <span class="w-1 rounded-sm" [style.height.px]="4 + niveau * 4"
            [class.bg-primary]="niveau <= value()" [class.bg-surface]="niveau > value()"></span>
        }
      </span>
      <span class="min-w-6 text-center text-xs tabular-nums text-muted" aria-live="polite">{{ value() }}/3</span>
      <button type="button" class="weight-button" [disabled]="disabled() || value() >= 3"
        [attr.aria-label]="'Augmenter la pondération de ' + label()" (click)="changer(1)">+</button>
    </div>
  `,
  styles: `
    :host { display: inline-flex; flex-shrink: 0; }
    .weight-button {
      display: grid; place-items: center; width: 28px; height: 28px; border-radius: 6px;
      color: var(--mat-sys-primary); font-size: 18px; cursor: pointer;
    }
    .weight-button:hover:not(:disabled) { background: var(--mat-sys-secondary-container); }
    .weight-button:focus-visible { outline: 2px solid var(--mat-sys-primary); outline-offset: 1px; }
    .weight-button:disabled { opacity: 0.3; cursor: default; }
  `,
})
export class PonderationControl {
  value = input(1);
  label = input.required<string>();
  disabled = input(false);
  valueChange = output<number>();
  readonly niveaux = [1, 2, 3];

  changer(delta: number) {
    const valeur = this.value() + delta;
    if (!this.disabled() && valeur >= 1 && valeur <= 3) this.valueChange.emit(valeur);
  }
}
