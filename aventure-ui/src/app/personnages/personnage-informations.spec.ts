import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PersonnageInformations } from './personnage-informations';

const base = 'http://localhost:8081/aventure/a/personnage/p';
describe('Informations du personnage', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [PersonnageInformations], providers: [provideHttpClient(), provideHttpClientTesting()] }));
  it('hides the inventory when a finalized sheet owns its display', async () => {
    const fixture = TestBed.createComponent(PersonnageInformations);
    fixture.componentRef.setInput('aventureId', 'a');
    fixture.componentRef.setInput('personnage', { id: 'p', name: 'Arthur', inventaire: ['Épée'] });
    fixture.componentRef.setInput('afficherInventaire', false);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).not.toContain('Épée');
    expect(fixture.nativeElement.textContent).not.toContain('Inventaire');
    expect(fixture.nativeElement.textContent).toContain('Historique');
  });
  it('displays existing data, edits the description and appends entries while keeping failed drafts', async () => {
    const fixture = TestBed.createComponent(PersonnageInformations); const c = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    fixture.componentRef.setInput('aventureId', 'a');
    fixture.componentRef.setInput('personnage', { id: 'p', name: 'Arthur', description: 'Un roi', historique: 'Couronné', inventaire: ['Épée'] });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Couronné'); expect(fixture.nativeElement.textContent).toContain('Épée');
    c.modifierDescription(); expect(c.description).toBe('Un roi'); c.description = 'Un roi blessé'; c.enregistrerDescription();
    const description = http.expectOne(`${base}/description`); expect(description.request.method).toBe('PUT');
    expect(description.request.body).toEqual({ texte: 'Un roi blessé' }); description.flush(null);
    c.historique = ' Une rencontre '; c.ajouterHistorique(); c.ajouterHistorique();
    http.expectOne(`${base}/historique`).flush(null, { status: 500, statusText: 'Error' });
    expect(c.historique).toBe(' Une rencontre '); c.ajouterHistorique();
    const ajout = http.expectOne(`${base}/historique`); expect(ajout.request.body).toEqual({ texte: 'Une rencontre' }); ajout.flush(null);
    expect(c.historique).toBe('');
    c.objet = 'Bouclier'; c.ajouterObjet(); http.expectOne(`${base}/inventaire`).flush(null);
    expect(c.objet).toBe(''); http.verify();
  });
});
