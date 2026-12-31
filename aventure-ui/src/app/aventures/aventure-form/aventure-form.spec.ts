import { signal } from '@angular/core';
import { SystemesJeuStore } from '../../common/systemes-jeu.store';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AventureForm } from './aventure-form';
import { AventureStore } from '../aventure.store';
import { UniversService } from '../../univers/univers.service';

describe('AventureForm game system', () => {
  const store = { createAventure: vi.fn() };
  beforeEach(() => {
    vi.clearAllMocks();
    store.createAventure.mockReturnValue(of('aventure-1'));
    TestBed.configureTestingModule({ imports: [AventureForm], providers: [{ provide: UniversService, useValue: { lister: () => of([{ id: 'univers-1', nom: 'Terre du Milieu', description: '', archive: false }]) } }, { provide: AventureStore, useValue: store }, { provide: SystemesJeuStore, useValue: { charger: vi.fn(), definitions: signal([{ id: 'THE_ONE_RING_2E', libelle: 'Anneau Unique' }, { id: 'BRUME_1', libelle: 'Brume' }]), erreur: signal(''), chargement: signal(false) } }] });
  });

  it('requires a game system and sends the selected system when creating an adventure', async () => {
    const fixture = TestBed.createComponent(AventureForm);
    await fixture.whenStable();
    const form = fixture.componentInstance;
    form.titre.setValue('Voyage');
    form.submit();
    expect(store.createAventure).not.toHaveBeenCalled();
    form.systemeJeu.setValue('BRUME_1');
    form.submit();
    expect(store.createAventure).toHaveBeenCalledWith('Voyage', 'BRUME_1');
  });

  it('sends an optional universe independently of the selected system', async () => {
    const fixture = TestBed.createComponent(AventureForm);
    await fixture.whenStable();
    const form = fixture.componentInstance;
    form.titre.setValue('Voyage');
    form.systemeJeu.setValue('THE_ONE_RING_2E');
    form.universId.setValue('univers-1');
    form.submit();
    expect(store.createAventure).toHaveBeenCalledWith('Voyage', 'THE_ONE_RING_2E', 'univers-1');
  });
});
