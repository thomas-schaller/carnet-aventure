import { TestBed } from '@angular/core/testing';
import { PassagesVue } from './passages-vue';

describe('Affichage du récit', () => {
  it('conserve les guillemets de chaque réplique dans un encadrement commun et conserve la mise en forme du résumé', async () => {
    const fixture = TestBed.createComponent(PassagesVue);
    fixture.componentRef.setInput('passages', [
      { id:'1',type:'DIALOGUE',texte:'Bonjour',nom:'Inconnu',personnageId:'a' },
      { id:'2',type:'DIALOGUE',texte:'Bonsoir',nom:'Éloi',personnageId:'b' },
      { id:'3',type:'DESCRIPTION',texteLibre:true,texteRiche:true,texte:'<p><strong>Combat</strong><em> difficile</em><img src="data:image/png;base64,AAAA"><script>bad()</script></p>' },
    ]);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('.groupe-dialogues')).toHaveLength(1);
    expect(element.querySelector('.groupe-dialogues')?.querySelectorAll('blockquote')).toHaveLength(2);
    expect([...element.querySelectorAll('blockquote')].map(e => e.textContent?.trim())).toEqual(['« - Bonjour »', '« - Bonsoir »']);
    expect(element.querySelector('strong')?.textContent).toBe('Combat');
    expect(element.querySelector('em')?.textContent).toBe(' difficile');
    expect(element.querySelector('.ql-editor img')).toBeTruthy();
    expect(element.querySelector('script')).toBeNull();
  });
});
