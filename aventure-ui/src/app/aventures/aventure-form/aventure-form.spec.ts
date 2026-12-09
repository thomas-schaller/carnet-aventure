import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AventureForm } from './aventure-form';
import { AventureStore } from '../aventure.store';

describe('AventureForm game system', () => {
  const store = { createAventure: vi.fn() };
  beforeEach(() => {
    vi.clearAllMocks();
    store.createAventure.mockReturnValue(of('aventure-1'));
    TestBed.configureTestingModule({ imports: [AventureForm], providers: [{ provide: AventureStore, useValue: store }] });
  });

  it('requires a game system and sends the selected system when creating an adventure', async () => {
    const fixture = TestBed.createComponent(AventureForm);
    await fixture.whenStable();
    const form = fixture.componentInstance;
    form.titre.setValue('Voyage');
    form.submit();
    expect(store.createAventure).not.toHaveBeenCalled();
    form.systemeJeu.setValue('ANNEAU_UNIQUE_V2');
    form.submit();
    expect(store.createAventure).toHaveBeenCalledWith('Voyage', 'ANNEAU_UNIQUE_V2');
  });
});
