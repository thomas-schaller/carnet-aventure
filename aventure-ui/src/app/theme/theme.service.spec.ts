import { TestBed } from '@angular/core/testing';
import { ThemeService, PALETTES } from './theme.service';

describe('Apparence Material 3', () => {
  beforeEach(() => localStorage.removeItem('carnet-theme'));
  afterEach(() => { localStorage.removeItem('carnet-theme'); document.documentElement.removeAttribute('data-palette'); document.documentElement.style.removeProperty('color-scheme'); });
  it('applies every palette in light and dark modes and persists the selection', () => {
    const theme = TestBed.inject(ThemeService);
    expect(PALETTES.map(p => p.id)).toContain('green');
    for (const palette of PALETTES) {
      theme.choisirPalette(palette.id);
      expect(document.documentElement.dataset['palette']).toBe(palette.id);
      for (const mode of ['light', 'dark'] as const) {
        theme.choisirMode(mode);
        expect(document.documentElement.style.colorScheme).toBe(mode);
        expect(JSON.parse(localStorage.getItem('carnet-theme')!)).toEqual({ palette: palette.id, mode });
      }
    }
    theme.choisirMode('system');
    expect(document.documentElement.style.colorScheme).toBe('light dark');
  });
  it('restores preferences and tolerates corrupted or unknown stored values', () => {
    localStorage.setItem('carnet-theme', JSON.stringify({ palette: 'rose-red', mode: 'light' }));
    expect(TestBed.inject(ThemeService).palette()).toBe('rose-red');
    TestBed.resetTestingModule();
    localStorage.setItem('carnet-theme', 'invalid');
    expect(TestBed.inject(ThemeService).mode()).toBe('system');
    TestBed.resetTestingModule();
    localStorage.setItem('carnet-theme', JSON.stringify({ palette: 'inconnu', mode: 'inconnu' }));
    expect(TestBed.inject(ThemeService).palette()).toBe('green');
  });
});
