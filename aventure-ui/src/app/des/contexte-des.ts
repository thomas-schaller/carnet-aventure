import { Injectable, computed, signal, type Signal, type WritableSignal } from '@angular/core';
import type { RollRequest, RollResult } from '@thomas-schaller/dice-contracts';
import type { VueJournal } from '../common/journal.model';

interface JournalOuvert {
  id: string;
  journal: WritableSignal<VueJournal | null>;
  archive: Signal<number | null>;
  chargement: Signal<boolean>;
  testEffectue: Signal<boolean>;
}

export interface ActionPreparee {
  id: string;
  aventure: string;
  numeroScene: number;
  libelle: string;
  request: RollRequest;
  enCours: Signal<boolean>;
  enregistrer: (resultat: RollResult) => void;
  automatique?: boolean;
  resultat?: RollResult;
}

@Injectable({ providedIn: 'root' })
export class ContexteDes {
  private readonly courant = signal<JournalOuvert | null>(null);

  private readonly preparation = signal<ActionPreparee | null>(null);
  readonly action = this.preparation.asReadonly();

  readonly jetActionEnCours = signal(false);
  readonly dernierResultat = signal<RollResult | null>(null);
  readonly annulationPossible = computed(() => {
    const action = this.action();
    return !!action && !action.automatique && !action.resultat && !action.enCours() && !this.jetActionEnCours();
  });

  annulerAction(id: string) {
    if (this.action()?.id === id && this.annulationPossible()) this.terminerAction(id);
  }

  preparerAction(action: ActionPreparee): boolean {
    const cible = this.cible();
    if (this.action() || !cible || cible.aventure !== action.aventure || cible.numeroScene !== action.numeroScene) return false;
    this.dernierResultat.set(null);
    this.preparation.set(action);
    return true;
  }

  terminerAction(id: string) {
    if (this.action()?.id === id) this.preparation.set(null);
  }

  recevoirAction(id: string, resultat: RollResult) {
    const action = this.action();
    const cible = this.cible();
    if (!action || action.id !== id || action.resultat || cible?.aventure !== action.aventure ||
        cible.numeroScene !== action.numeroScene) return;
    this.dernierResultat.set(resultat);
    this.preparation.set({ ...action, resultat });
    action.enregistrer(resultat);
  }

  reessayerAction() {
    const action = this.action();
    const cible = this.cible();
    if (action?.resultat && !action.enCours() && cible?.aventure === action.aventure &&
        cible.numeroScene === action.numeroScene) action.enregistrer(action.resultat);
  }

  readonly cible = computed(() => {
    const page = this.courant();
    const vue = page?.journal();
    if (!page || !vue || page.chargement() || page.archive() !== null || !page.testEffectue()) return null;
    return { aventure: page.id, numeroScene: vue.numeroScene };
  });

  ouvrir(page: JournalOuvert) {
    if (this.courant() !== page) this.preparation.set(null);
    this.courant.set(page);
    return () => {
      if (this.courant() === page) { this.courant.set(null); this.preparation.set(null); }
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

