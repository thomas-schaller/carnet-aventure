import { TestBed } from '@angular/core/testing';
import { PassageVue } from './passage-vue';
import { Personnage } from '../common/personnage.model';

describe('PassageVue', () => {
  it('conserve le nom historique et actualise le portrait et la couleur', async () => {
    const fixture = TestBed.createComponent(PassageVue);
    fixture.componentRef.setInput('passage', { id: 'dialogue', type: 'DIALOGUE', personnageId: 'p', nom: 'Inconnu', texte: '<script>Bonjour</script>' });
    const personnage: Personnage = { id: 'p', name: 'Éloi', description: '', historique: '', inventaire: [], couleur: '#123456', image: 'data:image/png;base64,AAAA' };
    fixture.componentRef.setInput('personnages', [personnage]);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('figcaption')?.textContent).toBe('Inconnu');
    expect(element.querySelector('blockquote')?.textContent).toContain('« - <script>Bonjour</script> »');
    expect(element.querySelector('script')).toBeNull();
    expect(element.querySelector('img')?.getAttribute('src')).toBe(personnage.image);
    fixture.componentRef.setInput('personnages', [{ ...personnage, image: 'data:image/png;base64,BBBB', couleur: '#abcdef' }]);
    await fixture.whenStable();
    expect(element.querySelector('figcaption')?.textContent).toBe('Inconnu');
    expect(element.querySelector('img')?.getAttribute('src')).toBe('data:image/png;base64,BBBB');
    expect((element.querySelector('figure') as HTMLElement).style.borderColor).toBe('rgb(171, 205, 239)');
  });

  it('affiche une description illustrée avec du texte échappé', async () => {
    const fixture = TestBed.createComponent(PassageVue);
    fixture.componentRef.setInput('passage', { id: 'description', type: 'DESCRIPTION', texte: '<b>Le pont</b>', image: 'data:image/png;base64,AAAA' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.description p').textContent).toBe('<b>Le pont</b>');
    expect(fixture.nativeElement.querySelector('b')).toBeNull();
    expect(fixture.nativeElement.querySelector('.description img')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.portrait')).toBeNull();
  });
});
