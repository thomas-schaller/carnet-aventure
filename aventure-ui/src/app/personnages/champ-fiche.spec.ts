import { TestBed } from '@angular/core/testing';
import { ChampFiche } from './champ-fiche';
describe('Formulaires du gestionnaire', () => {
  it('refuse un ajout au-delà du quota ou hors catalogue mais laisse retirer un ancien choix invalide', async () => {
    const fixture = TestBed.createComponent(ChampFiche);
    fixture.componentRef.setInput('schema', { type: 'array', 'x-choice-list': true, maxItems: 2, items: { type: 'string', enum: ['PERCEPTION', 'INTUITION', 'DISCRETION'] } });
    fixture.componentRef.setInput('value', ['PERCEPTION', 'ATHLETISME']);
    await fixture.whenStable();
    const emitted = vi.fn(); fixture.componentInstance.valueChange.subscribe(emitted);
    fixture.componentInstance.basculer('INTUITION'); fixture.componentInstance.basculer('RELIGION');
    expect(emitted).not.toHaveBeenCalled();
    const ancienChoix = fixture.nativeElement.querySelector('input[type=checkbox]:checked') as HTMLInputElement;
    expect(ancienChoix.disabled).toBe(false); ancienChoix.click();
    expect(emitted).toHaveBeenLastCalledWith(['PERCEPTION']);
    fixture.componentRef.setInput('value', ['PERCEPTION']); await fixture.whenStable();
    fixture.componentInstance.basculer('INTUITION');
    expect(emitted).toHaveBeenLastCalledWith(['PERCEPTION', 'INTUITION']);
  });
  it('renders nested ability maps and catalog choices without exposing version fields', async () => {
    const fixture = TestBed.createComponent(ChampFiche);
    fixture.componentRef.setInput('schema', { type: 'object', properties: {
      version: { type: 'integer' }, culture: { type: 'string', enum: ['HOBBIT'], 'x-labels': { HOBBIT: 'Hobbit de la Comté' } },
      scores: { type: 'object', propertyNames: { enum: ['FORCE'] }, additionalProperties: { type: 'integer' } },
    } });
    fixture.componentRef.setInput('value', { version: 7, scores: { FORCE: 15 } });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Hobbit de la Comté');
    expect(fixture.nativeElement.textContent).not.toContain('version');
    expect(fixture.nativeElement.querySelector('input[type="number"]').value).toBe('15');
    const emitted = vi.fn(); fixture.componentInstance.valueChange.subscribe(emitted);
    fixture.componentInstance.changer('culture', 'HOBBIT');
    expect(emitted).toHaveBeenCalledWith({ version: 7, scores: { FORCE: 15 }, culture: 'HOBBIT' });
  });
});

describe('Libellés des choix', () => {
  it('utilise les traductions du guide dans les champs imbriqués', async () => {
    const fixture = TestBed.createComponent(ChampFiche);
    fixture.componentRef.setInput('labels', { TREASURE_HUNTER: 'Chasseur de trésors' });
    fixture.componentRef.setInput('schema', { type: 'object', properties: {
      calling: { type: 'string', enum: ['TREASURE_HUNTER'] },
      methode: { type: 'string', enum: ['TABLEAU_STANDARD', 'ACHAT_DE_POINTS', 'TIRAGE_AUX_DES'] },
    } });
    await fixture.whenStable();
    const texte = fixture.nativeElement.textContent;
    expect(texte).toContain('Vocation'); expect(texte).toContain('Chasseur de trésors');
    expect(texte).toContain('Tableau standard'); expect(texte).toContain('Achat de points'); expect(texte).toContain('Tirage aux dés');
    expect(texte).not.toContain('treasure');
  });
  it('réserve la saisie libre aux descriptions explicitement facultatives', async () => {
    const fixture = TestBed.createComponent(ChampFiche);
    fixture.componentRef.setInput('schema', { type: 'string' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('textarea')).toBeNull();
    fixture.componentRef.setInput('schema', { type: 'string', 'x-free-text': true });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('textarea')).not.toBeNull();
  });

});
