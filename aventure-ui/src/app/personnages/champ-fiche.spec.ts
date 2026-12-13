import { TestBed } from '@angular/core/testing';
import { ChampFiche } from './champ-fiche';
describe('Formulaires du gestionnaire', () => {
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
