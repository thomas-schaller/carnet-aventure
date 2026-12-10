import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';

export const PALETTES = [
  { id: 'azure-blue', label: 'Azur / Bleu' }, { id: 'rose-red', label: 'Rose / Rouge' },
  { id: 'cyan-orange', label: 'Cyan / Orange' }, { id: 'magenta-violet', label: 'Magenta / Violet' },
  { id: 'green', label: 'Vert forêt' },
] as const;
export type Palette = typeof PALETTES[number]['id'];
export type Mode = 'light' | 'dark' | 'system';
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private document = inject(DOCUMENT);
  readonly palettes = PALETTES;
  palette = signal<Palette>('green');
  mode = signal<Mode>('system');
  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem('carnet-theme') ?? '{}');
      if (PALETTES.some(p => p.id === saved.palette)) this.palette.set(saved.palette);
      if (['light', 'dark', 'system'].includes(saved.mode)) this.mode.set(saved.mode);
    } catch { /* Les préférences sont facultatives. */ }
    this.appliquer();
  }
  choisirPalette(value: Palette) { if (PALETTES.some(p => p.id === value)) { this.palette.set(value); this.appliquer(); } }
  choisirMode(value: Mode) { if (['light', 'dark', 'system'].includes(value)) { this.mode.set(value); this.appliquer(); } }
  private appliquer() {
    this.document.documentElement.dataset['palette'] = this.palette();
    this.document.documentElement.style.colorScheme = this.mode() === 'system' ? 'light dark' : this.mode();
    try { localStorage.setItem('carnet-theme', JSON.stringify({ palette: this.palette(), mode: this.mode() })); } catch { }
  }
}
