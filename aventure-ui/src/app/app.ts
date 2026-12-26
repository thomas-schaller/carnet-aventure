import { Lanceur } from './des/lanceur';
import { afterRenderEffect, ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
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
  private readonly bandeau = viewChild.required<Navbar, ElementRef<HTMLElement>>('bandeau', { read: ElementRef });
  protected readonly basBandeau = signal(0);

  constructor() {
    afterRenderEffect((onCleanup) => {
      if (!this.aventureDes()) return;
      const element = this.bandeau().nativeElement;
      const aligner = () => this.basBandeau.set(Math.max(0, element.getBoundingClientRect().bottom));
      aligner();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(aligner);
      observer.observe(element);
      window.addEventListener('scroll', aligner, { passive: true });
      onCleanup(() => {
        observer.disconnect();
        window.removeEventListener('scroll', aligner);
      });
    });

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
