import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { CadrageImage } from '../common/personnage.model';

export interface PortraitCadrageData {
  image: string;
  nom: string;
  cadrage?: CadrageImage | null;
}

@Component({
  selector: 'app-portrait-cadrage-dialog',
  imports: [MatDialogModule, MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>Recadrer l’image de {{ data.nom }}</h2>
    <mat-dialog-content>
      <p class="mb-4 text-sm">Déplacez l’image pour choisir la zone visible, puis ajustez le zoom.</p>
      <div class="portrait-frame" tabindex="0" role="group"
        aria-label="Zone du portrait. Déplacez l’image avec la souris, le doigt ou les flèches du clavier."
        (pointerdown)="commencer($event)" (pointermove)="deplacer($event)"
        (pointerup)="terminer($event)" (pointercancel)="terminer($event)" (lostpointercapture)="drag = null"
        (keydown)="clavier($event)" (wheel)="molette($event)">
        <img [src]="data.image" [alt]="'Aperçu du portrait de ' + data.nom" draggable="false"
          [style.object-position]="position()" [style.transform-origin]="position()"
          [style.transform]="'scale(' + cadrage().zoom + ')'"
          (load)="charger($event)" (error)="erreur.set('Impossible de lire cette image.')" />
      </div>
      <p class="mt-2 text-sm">La zone carrée correspond au portrait affiché dans la liste.</p>
      <div class="zoom-controls">
        <button matButton type="button" aria-label="Dézoomer" [disabled]="cadrage().zoom <= 1" (click)="zoomer(cadrage().zoom - 0.1)">−</button>
        <label for="portrait-zoom">Zoom</label>
        <input id="portrait-zoom" type="range" min="1" max="4" step="0.01" [value]="cadrage().zoom"
          (input)="zoomer(+$any($event.target).value)" />
        <output for="portrait-zoom">{{ pourcentage() }} %</output>
        <button matButton type="button" aria-label="Zoomer" [disabled]="cadrage().zoom >= 4" (click)="zoomer(cadrage().zoom + 0.1)">+</button>
      </div>
      @if (erreur()) { <p role="alert">{{ erreur() }}</p> }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton type="button" (click)="reinitialiser()">Réinitialiser</button>
      <button matButton type="button" mat-dialog-close>Annuler</button>
      <button matButton="filled" type="button" [disabled]="!charge() || !!erreur()" (click)="enregistrer()">Enregistrer le cadrage</button>
    </mat-dialog-actions>
  `,
  styles: `
    .portrait-frame {
      width: min(100%, 320px);
      aspect-ratio: 1;
      margin-inline: auto;
      overflow: hidden;
      border-radius: 12px;
      outline: 1px solid var(--mat-sys-primary);
      background: var(--mat-sys-surface-container);
      cursor: grab;
      touch-action: none;
      user-select: none;
    }
    .portrait-frame:active { cursor: grabbing; }
    .portrait-frame:focus-visible { outline: 3px solid var(--mat-sys-primary); outline-offset: 3px; }
    .portrait-frame img { display: block; width: 100%; height: 100%; object-fit: cover; max-width: none; pointer-events: none; }
    .zoom-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; }
    .zoom-controls input { flex: 1; min-width: 70px; width: 100px; accent-color: var(--mat-sys-primary); }
    .zoom-controls output { min-width: 48px; font-size: 14px; }
  `,
})
export class PortraitCadrageDialog {
  readonly data = inject<PortraitCadrageData>(MAT_DIALOG_DATA);
  private dialog = inject(MatDialogRef<PortraitCadrageDialog, CadrageImage>);
  cadrage = signal<CadrageImage>({ ...(this.data.cadrage ?? { zoom: 1, x: 50, y: 50 }) });
  position = computed(() => `${this.cadrage().x}% ${this.cadrage().y}%`);
  pourcentage = computed(() => Math.round(this.cadrage().zoom * 100));
  charge = signal(false);
  erreur = signal('');
  private largeur = 0;
  private hauteur = 0;
  drag: { id: number; x: number; y: number } | null = null;

  charger(event: Event) {
    const image = event.target as HTMLImageElement;
    this.largeur = image.naturalWidth;
    this.hauteur = image.naturalHeight;
    this.charge.set(this.largeur > 0 && this.hauteur > 0);
  }

  zoomer(zoom: number) {
    this.cadrage.update(c => ({ ...c, zoom: Math.min(4, Math.max(1, zoom)) }));
  }

  reinitialiser() { this.cadrage.set({ zoom: 1, x: 50, y: 50 }); }

  commencer(event: PointerEvent) {
    if (!this.charge() || (event.pointerType === 'mouse' && event.button !== 0) || this.drag) return;
    const frame = event.currentTarget as HTMLElement;
    frame.focus();
    frame.setPointerCapture(event.pointerId);
    this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.preventDefault();
  }

  deplacer(event: PointerEvent) {
    if (!this.drag || event.pointerId !== this.drag.id) return;
    const frame = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const scale = Math.max(frame.width / this.largeur, frame.height / this.hauteur) * this.cadrage().zoom;
    const overflowX = this.largeur * scale - frame.width;
    const overflowY = this.hauteur * scale - frame.height;
    const dx = event.clientX - this.drag.x;
    const dy = event.clientY - this.drag.y;
    this.cadrage.update(c => ({ ...c,
      x: overflowX > 0 ? Math.max(0, Math.min(100, c.x - dx / overflowX * 100)) : c.x,
      y: overflowY > 0 ? Math.max(0, Math.min(100, c.y - dy / overflowY * 100)) : c.y,
    }));
    this.drag = { ...this.drag, x: event.clientX, y: event.clientY };
  }

  terminer(event: PointerEvent) {
    if (this.drag?.id !== event.pointerId) return;
    this.drag = null;
    const frame = event.currentTarget as HTMLElement;
    if (frame.hasPointerCapture(event.pointerId)) frame.releasePointerCapture(event.pointerId);
  }

  clavier(event: KeyboardEvent) {
    const directions: Record<string, [number, number]> = {
      ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2],
    };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    this.cadrage.update(c => ({ ...c,
      x: Math.max(0, Math.min(100, c.x + direction[0])),
      y: Math.max(0, Math.min(100, c.y + direction[1])),
    }));
  }

  molette(event: WheelEvent) {
    event.preventDefault();
    this.zoomer(this.cadrage().zoom - Math.sign(event.deltaY) * 0.1);
  }

  enregistrer() {
    if (this.charge() && !this.erreur()) this.dialog.close(this.cadrage());
  }
}
