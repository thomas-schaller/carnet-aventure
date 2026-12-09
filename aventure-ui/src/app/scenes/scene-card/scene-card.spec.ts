import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideRouter } from '@angular/router';
import { SceneCard } from './scene-card';

describe('SceneCard', () => {
  let component: SceneCard;
  let fixture: ComponentFixture<SceneCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SceneCard],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(SceneCard);
    fixture.componentRef.setInput('scene', {
      id: 'scene-1',
      titre: 'La clairière',
      description: '<p>Un vieux sentier traverse la forêt.</p>',
      numeroScene: 1,
    });
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('does not generate a broken link when the API omits the scene identifier', async () => {
    fixture.componentRef.setInput('scene', {
      titre: 'Ancienne scène', description: 'Description', numeroScene: 1,
    });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('a')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Ancienne scène');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the scene title, number, and description', () => {
    const content = fixture.nativeElement.textContent as string;

    expect(content).toContain('La clairière');
    expect(content).toContain('Scène 1');
    expect(content).toContain('Un vieux sentier traverse la forêt.');
  });
});
