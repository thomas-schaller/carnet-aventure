import { Injectable, computed, signal, type Signal, type WritableSignal } from '@angular/core';
import type { VueJournal } from '../common/journal.model';

interface JournalOuvert {
  id: string;
  journal: WritableSignal<VueJournal | null>;
  archive: Signal<number | null>;
  chargement: Signal<boolean>;
  testEffectue: Signal<boolean>;
}

@Injectable({ providedIn: 'root' })
export class ContexteDes {
  private readonly courant = signal<JournalOuvert | null>(null);

  readonly cible = computed(() => {
    const page = this.courant();
    const vue = page?.journal();
    if (!page || !vue || page.chargement() || page.archive() !== null || !page.testEffectue()) return null;
    return { aventure: page.id, numeroScene: vue.numeroScene };
  });

  ouvrir(page: JournalOuvert) {
    this.courant.set(page);
    return () => {
      if (this.courant() === page) this.courant.set(null);
    };
  }

  actualiser(aventure: string, vue: VueJournal) {
    const page = this.courant();
    if (page?.id !== aventure) return;
    page.journal.update((actuelle) => {
      if (
        !actuelle ||
        actuelle.numeroScene !== vue.numeroScene ||
        actuelle.entrees.length > vue.entrees.length
      )
        return actuelle;
      return vue;
    });
  }
}
