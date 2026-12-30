import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { PassagesEditor } from './passages-editor';

describe('Édition des résumés', () => {
  it('ajoute un résumé riche après une description et affiche les outils de mise en forme', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    const fixture = TestBed.createComponent(PassagesEditor);
    fixture.componentRef.setInput('passages', [{id:'description',type:'DESCRIPTION',texte:'Un pont'}]);
    fixture.componentInstance.passagesChange.subscribe(passages => fixture.componentRef.setInput('passages', passages));
    await fixture.whenStable();
    const bouton = [...fixture.nativeElement.querySelectorAll('button')].find((b: any) => b.textContent.includes('Ajouter un résumé à la suite')) as HTMLButtonElement;
    bouton.click(); await fixture.whenStable();
    expect(fixture.componentInstance.passages()).toHaveLength(2);
    expect(fixture.componentInstance.passages()[1]).toMatchObject({texteLibre:true,texteRiche:true,texte:''});
    await vi.waitFor(async () => {
      fixture.detectChanges(); await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('button.ql-bold')).toBeTruthy();
    }, { timeout: 10000 });
    expect(fixture.nativeElement.querySelector('button.ql-italic')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('button.ql-image')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.ql-editor')?.getAttribute('contenteditable')).toBe('true');
    fixture.componentInstance.modifierRiche(1,'<p><strong>Le combat</strong></p>');
    expect(fixture.componentInstance.passages()[1].texte).toContain('<strong>');
  });
});
