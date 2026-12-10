import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-delete-aventure-dialog',
  imports: [MatDialogModule, MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>Supprimer l’aventure ?</h2>
    <mat-dialog-content>
      <p>Voulez-vous vraiment supprimer l’aventure « {{ data.titre }} » ?</p>
      <p>Cette action est définitive.</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton type="button" id="cancel-delete-aventure" [mat-dialog-close]="false">
        Annuler
      </button>
      <button mat-flat-button type="button" class="confirm-delete" [mat-dialog-close]="true">
        Supprimer
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    button.confirm-delete {
      background-color: var(--mat-sys-error);
      color: var(--mat-sys-on-error);
    }
  `,
})
export class DeleteAventureDialog {
  readonly data = inject<{ titre: string }>(MAT_DIALOG_DATA);
}
