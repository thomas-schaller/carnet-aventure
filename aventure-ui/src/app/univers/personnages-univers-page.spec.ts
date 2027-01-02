import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AventureStore } from '../aventures/aventure.store';
import { PersonnagesUniversService } from './personnages-univers.service';
import { PersonnagesUniversPage } from './personnages-univers-page';

describe('PersonnagesUniversPage', () => {
  it('conserve le brouillon en erreur, puis crée, modifie et retire une identité', async () => {
    const p = { id: 'p', universId: 'u', nom: 'Alia', portrait: null, description: [], biographie: [] };
    const service = {
      lister: vi.fn().mockReturnValue(of([p])),
      consulter: vi.fn().mockReturnValue(of(p)),
      creer: vi.fn().mockReturnValueOnce(throwError(() => new Error())).mockReturnValue(of(p)),
      modifier: vi.fn().mockReturnValue(of({ ...p, nom: 'Alia II' })),
      retirer: vi.fn().mockReturnValue(of(undefined)),
    };
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), { provide: ActivatedRoute, useValue: { snapshot: { params: { id: 'u' } } } },
      { provide: AventureStore, useValue: { resetSelected: vi.fn() } },
      { provide: PersonnagesUniversService, useValue: service },
    ] });
    const fixture = TestBed.createComponent(PersonnagesUniversPage);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    page.creer();
    page.nom.set('Alia');
    page.enregistrer();
    expect(page.edition()).toBe(true);
    expect(page.nom()).toBe('Alia');
    page.enregistrer();
    expect(service.creer).toHaveBeenLastCalledWith('u', { nom: 'Alia', portrait: null, description: [], biographie: [] });
    expect(page.selection()).toEqual(p);
    page.editer();
    page.nom.set('Alia II');
    page.enregistrer();
    expect(service.modifier).toHaveBeenCalledWith('u', 'p', { nom: 'Alia II', portrait: null, description: [], biographie: [] });
    page.retirer();
    expect(service.retirer).not.toHaveBeenCalled();
    page.confirmation.set(true);
    page.retirer();
    expect(service.retirer).toHaveBeenCalledWith('u', 'p');
    expect(page.selection()).toBeNull();
  });
});
