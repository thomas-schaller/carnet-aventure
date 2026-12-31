import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PassageForm } from './passage-form';

describe('PassageForm', () => {
  beforeEach(() => TestBed.configureTestingModule({providers:[provideHttpClient(), provideHttpClientTesting()]}));
  it('crée un inconnu sans quitter le dialogue et conserve les paroles en cas d’erreur', async () => {
    const fixture = TestBed.createComponent(PassageForm);
    fixture.componentRef.setInput('aventureId', 'a1');
    await fixture.whenStable();
    const component = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    const cree = vi.fn(); component.personnageCree.subscribe(cree);
    component.personnageId = '__inconnu__'; component.descriptionInconnu = 'Un voyageur'; component.texte = 'Bonjour';
    component.creerInconnu();
    const premiere = http.expectOne(r => r.url.endsWith('/aventure/a1/personnage'));
    expect(premiere.request.body.name).toBe('Inconnu');
    premiere.flush('Erreur', {status:503,statusText:'Unavailable'});
    expect(component.texte).toBe('Bonjour'); expect(component.erreur()).toContain('Impossible');
    component.creerInconnu();
    http.expectOne(r => r.url.endsWith('/aventure/a1/personnage')).flush('inconnu-1');
    expect(component.personnageId).toBe('inconnu-1');
    expect(cree).toHaveBeenCalledWith(expect.objectContaining({id:'inconnu-1',name:'Inconnu',description:'Un voyageur'}));
    const ajoute = vi.fn(); component.passageAjoute.subscribe(ajoute); component.ajouter();
    expect(ajoute).toHaveBeenCalledWith(expect.objectContaining({personnageId:'inconnu-1',nom:'Inconnu',texte:'Bonjour'}));
    http.verify();
  });

  it('conserve la saisie jusqu’à la confirmation du parent et garde le lien du personnage', async () => {
    const fixture = TestBed.createComponent(PassageForm);
    fixture.componentRef.setInput('personnages', [{ id: 'p', name: 'Inconnu' }]);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    component.personnageId = 'p'; component.texte = 'Bonjour';
    const emis = vi.fn(); component.passageAjoute.subscribe(emis);
    component.ajouter();
    expect(emis).toHaveBeenCalledWith(expect.objectContaining({ type: 'DIALOGUE', personnageId: 'p', nom: 'Inconnu', texte: 'Bonjour' }));
    expect(component.texte).toBe('Bonjour');
    fixture.componentRef.setInput('resetVersion', 1);
    await fixture.whenStable();
    expect(component.texte).toBe('');
  });
  it('refuse un dialogue sans locuteur et une image trop volumineuse', async () => {
    const fixture = TestBed.createComponent(PassageForm); await fixture.whenStable();
    const component = fixture.componentInstance;
    component.texte = 'Bonjour';
    const emis = vi.fn(); component.passageAjoute.subscribe(emis);
    component.ajouter(); expect(emis).not.toHaveBeenCalled();
    component.chargerImage({ target: { files: [{ type: 'image/png', size: 6 * 1024 * 1024 }] } } as unknown as Event);
    expect(component.erreur()).toContain('5 Mo');
    component.type = 'DESCRIPTION'; component.ajouter();
    expect(emis).toHaveBeenCalledWith(expect.objectContaining({ type: 'DESCRIPTION', personnageId: null }));
  });
});
