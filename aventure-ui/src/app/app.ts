import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RepriseNavigation } from './common/reprise-navigation';
import { Navbar } from './layout/navbar/navbar';
import { Menu } from './layout/menu/menu';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navbar, Menu],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('aventure-ui');
  protected readonly reprise = inject(RepriseNavigation);
  constructor() {
    inject(Router).events.pipe(takeUntilDestroyed()).subscribe(evenement => {
      if (evenement instanceof NavigationEnd) this.reprise.cible.set(null);
    });
  }
}
