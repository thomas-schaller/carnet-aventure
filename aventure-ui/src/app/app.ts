import { Lanceur } from './des/lanceur';
import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RepriseNavigation } from './common/reprise-navigation';
import { Navbar } from './layout/navbar/navbar';
import { Menu } from './layout/menu/menu';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navbar, Menu, Lanceur],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('aventure-ui');
  protected readonly reprise = inject(RepriseNavigation);
  readonly aventureDes = signal<string | null>(null);
  constructor() {
    const router = inject(Router);
    router.events.pipe(takeUntilDestroyed()).subscribe(evenement => {
      if (evenement instanceof NavigationEnd) {
        this.reprise.cible.set(null);
        const page = router.routerState.snapshot.root.firstChild;
        this.aventureDes.set(page?.data['des'] ? page.paramMap.get('id') : null);
      }
    });
  }
}
