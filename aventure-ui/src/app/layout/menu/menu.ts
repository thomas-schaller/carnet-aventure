import { Component, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, PRIMARY_OUTLET, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { AventureStore } from '../../aventures/aventure.store';

@Component({
  selector: 'app-menu',
  imports: [RouterLink],
  templateUrl: './menu.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './menu.scss',
})
export class Menu {
  private store = inject(AventureStore);
  private router = inject(Router);
  aventureId = computed(() => this.store.selectedAventure()?.id);
  private url = toSignal(this.router.events.pipe(
    filter(event => event instanceof NavigationEnd),
    map(event => event.urlAfterRedirects),
  ), { initialValue: this.router.url });

  sectionActive = computed(() => {
    const segments = this.router.parseUrl(this.url()).root.children[PRIMARY_OUTLET]?.segments;
    if (!segments?.length && !this.aventureId()) return 'aventures';
    if (segments?.[0]?.path === 'univers') return 'univers';
    if (segments?.[0]?.path === 'configuration') return 'configuration';
    if (segments?.[0]?.path !== 'aventure' || segments[1]?.path !== this.aventureId()) return null;
    if (segments[2]?.path === 'univers') return 'univers-aventure';
    if (segments[2]?.path === 'journal') return 'journal';
    if (segments[2]?.path === 'intrigues') return 'intrigues';
    if (segments[2]?.path === 'personnages') return 'personnages';
    if (!segments[2] || segments[2].path === 'scene') return 'scenes';
    return null;
  });
}
