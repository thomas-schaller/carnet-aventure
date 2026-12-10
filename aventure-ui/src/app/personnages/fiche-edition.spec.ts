import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FicheEdition } from './fiche-edition';

describe('Modification directe d’une fiche', () => {
  it('prefills current values, preserves failed edits and saves without the creation wizard', async () => {
    TestBed.configureTestingModule({ imports: [FicheEdition], providers: [provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(FicheEdition); const c = fixture.componentInstance;
    fixture.componentRef.setInput('aventureId', 'a');
    fixture.componentRef.setInput('personnage', { id: 'p', name: 'Arthur', fiche: { systemeJeu: 'DND_5E_2024', niveau: 3,
      creationValidee: true, caracteristiques: { FORCE: 18 }, competences: { ATHLETISME: 6 } } });
    await fixture.whenStable();
    expect(c.niveau.value).toBe(3); expect(c.attributs.controls['FORCE'].value).toBe(18);
    expect(fixture.nativeElement.textContent).not.toContain('Origine du personnage');
    c.niveau.setValue(4); c.attributs.controls['FORCE'].setValue(20); fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
    const http = TestBed.inject(HttpTestingController);
    const failed = http.expectOne('http://localhost:8081/aventure/a/personnage/p/fiche/valeurs');
    expect(failed.request.body).toEqual({ niveau: 4, caracteristiques: { FORCE: 20 }, competences: { ATHLETISME: 6 } });
    failed.flush(null, { status: 500, statusText: 'Error' });
    expect(c.attributs.controls['FORCE'].value).toBe(20);
    c.enregistrer(); http.expectOne('http://localhost:8081/aventure/a/personnage/p/fiche/valeurs').flush(null);
    http.verify();
  });
});
