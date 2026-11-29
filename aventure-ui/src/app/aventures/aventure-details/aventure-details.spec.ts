import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { AventureDetails } from './aventure-details';
import { AventureStore } from '../aventure.store';

describe('AventureDetails', () => {
  it('displays scene cards linking to their details without an editing form', async () => {
    const store = {
      selectedAventure: signal({ scenes: [
        { id: 'scene-1', titre: 'La clairière', description: 'Forêt', numeroScene: 1 },
        { id: 'scene-2', titre: 'Le château', description: 'Tours', numeroScene: 2 },
      ] }), select: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [AventureDetails],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { params: { id: 'aventure-1' } } } },
        { provide: AventureStore, useValue: store },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(AventureDetails);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('app-scene-card').length).toBe(2);
    expect(fixture.nativeElement.querySelector('app-scene-form')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Modifier');
    expect(store.select).toHaveBeenCalledWith('aventure-1');
    const create = Array.from(fixture.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>)
      .find(link => link.textContent?.includes('Nouvelle scène'))!;
    expect(create.getAttribute('href')).toBe('/aventure/aventure-1/scene/nouvelle');
  });
});
