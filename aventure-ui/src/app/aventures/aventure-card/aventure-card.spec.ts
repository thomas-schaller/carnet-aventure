import { signal } from '@angular/core';
import { SystemesJeuStore } from '../../common/systemes-jeu.store';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';

import { AventureCard } from './aventure-card';
import { AventureStore } from '../aventure.store';

describe('AventureCard', () => {
  let component: AventureCard;
  let fixture: ComponentFixture<AventureCard>;
  let store: { deleteAventure: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };

  const dialogButton = (label: string) =>
    Array.from(document.querySelectorAll<HTMLButtonElement>('mat-dialog-container button'))
      .find((button) => button.textContent?.trim() === label)!;

  async function openDialog() {
    fixture.nativeElement.querySelector('button.delete-button').click();
    await fixture.whenStable();
  }

  async function waitForDialogClosed() {
    await fixture.whenStable();
    await vi.waitFor(() => {
      expect(document.querySelector('mat-dialog-container')).toBeNull();
    });
  }

  beforeEach(async () => {
    store = { deleteAventure: vi.fn() };
    router = { navigate: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [AventureCard],
      providers: [
        { provide: AventureStore, useValue: store },
        { provide: SystemesJeuStore, useValue: { definitions: signal([{ id: 'BRUME_1', libelle: 'Brume' }]) } },
        { provide: Router, useValue: router },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AventureCard);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('aventure', {
      id: 'aventure-1', titre: 'La forêt oubliée', notes: '',
    });
    await fixture.whenStable();
  });

  afterEach(async () => {
    TestBed.inject(MatDialog).closeAll();
    await waitForDialogClosed();
  });

  it('affiche le libellé distant et conserve un identifiant si le catalogue ne le contient plus', () => {
    fixture.componentRef.setInput('aventure', { id: 'a', titre: 'Brume', systemeJeu: 'BRUME_1' });
    expect(component.systemeJeuLibelle()).toBe('Brume');
    fixture.componentRef.setInput('aventure', { id: 'a', titre: 'Brume', systemeJeu: 'ARCHIVE_1' });
    expect(component.systemeJeuLibelle()).toBe('ARCHIVE_1');
  });

  it('demande confirmation sans supprimer ni ouvrir les détails', async () => {
    await openDialog();

    expect(document.querySelector('mat-dialog-container')?.textContent)
      .toContain('La forêt oubliée');
    expect(store.deleteAventure).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('ne supprime pas après annulation', async () => {
    await openDialog();
    dialogButton('Annuler').click();
    await waitForDialogClosed();

    expect(store.deleteAventure).not.toHaveBeenCalled();
  });

  it('supprime uniquement après confirmation', async () => {
    await openDialog();
    dialogButton('Supprimer').click();
    await waitForDialogClosed();

    expect(store.deleteAventure).toHaveBeenCalledExactlyOnceWith('aventure-1');
  });

  it('ne supprime pas après fermeture de la modale', async () => {
    await openDialog();
    TestBed.inject(MatDialog).closeAll();
    await waitForDialogClosed();

    expect(store.deleteAventure).not.toHaveBeenCalled();
  });
});
