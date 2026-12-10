import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { ThemeService } from './theme.service';

@Component({
  selector: 'app-theme-picker',
  imports: [MatButtonModule, MatMenuModule],
  template: `
    <button matButton [matMenuTriggerFor]="themes" aria-label="Choisir l’apparence"><span class="material-symbols-outlined" aria-hidden="true">palette</span> Apparence</button>
    <mat-menu #themes="matMenu">
      <div class="theme-menu-heading">Mode d’affichage</div>
      @for (mode of modes; track mode.id) {
        <button mat-menu-item (click)="theme.choisirMode(mode.id)" [attr.aria-current]="theme.mode() === mode.id ? 'true' : null">{{ theme.mode() === mode.id ? '✓ ' : '' }}{{ mode.label }}</button>
      }
      <div class="theme-menu-heading">Palettes Material 3</div>
      @for (palette of theme.palettes; track palette.id) {
        <button mat-menu-item (click)="theme.choisirPalette(palette.id)" [attr.aria-current]="theme.palette() === palette.id ? 'true' : null">{{ theme.palette() === palette.id ? '✓ ' : '' }}{{ palette.label }}</button>
      }
    </mat-menu>
  `,
})
export class ThemePicker {
  theme = inject(ThemeService);
  modes = [{ id: 'light', label: 'Clair' }, { id: 'dark', label: 'Sombre' }, { id: 'system', label: 'Selon l’appareil' }] as const;
}
