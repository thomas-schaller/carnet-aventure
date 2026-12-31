import { Component, computed, inject, input, ChangeDetectionStrategy } from '@angular/core';
import { Aventure } from '../../common/aventure.model';
import { SystemesJeuStore } from '../../common/systemes-jeu.store';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { AventureStore } from '../aventure.store';
import { DeleteAventureDialog } from './delete-aventure-dialog';
@Component({
  selector: 'app-aventure-card',
  imports: [MatCardModule, MatButtonModule, MatDialogModule],
  templateUrl: './aventure-card.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './aventure-card.scss',
})
export class AventureCard {

  aventure = input.required<Aventure>();
  private systemes = inject(SystemesJeuStore);
  systemeJeuLibelle = computed(() => {
    const systeme = this.aventure().systemeJeu;
    return systeme ? this.systemes.definitions().find(s => s.id === systeme)?.libelle ?? systeme : 'Système de jeu non défini';
  });
  router = inject(Router);
  private store = inject(AventureStore);
  private dialog = inject(MatDialog);

  selectionAventure() {
    this.router.navigate(['/aventure', this.aventure().id]);
    console.log('selected aventure : ' + this.aventure().id);
  }
  deleteAventure() {
    const aventure = this.aventure();
    this.dialog.open(DeleteAventureDialog, {
      data: { titre: aventure.titre },
      width: '440px',
      maxWidth: 'calc(100vw - 32px)',
      autoFocus: '#cancel-delete-aventure',
    }).afterClosed().subscribe((confirmed: boolean | undefined) => {
      if (confirmed === true) {
        this.store.deleteAventure(aventure.id);
      }
    });
  }
}
