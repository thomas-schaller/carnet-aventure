import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, Injectable, effect, inject, signal } from '@angular/core';
import { DICE_ANIMATION, DICE_ROLLER } from '@thomas-schaller/dice-angular';
import { HttpDiceRollerAdapter } from '@thomas-schaller/dice-adapter-http';
import { NoOpDiceAnimationAdapter } from '@thomas-schaller/dice-animation';
import type { DiceRollerPort, RollRequest, RollResult } from '@thomas-schaller/dice-contracts';
import { DiceRoller } from '@thomas-schaller/dice-ui';
import { AventureService } from '../aventures/aventure.service';
import { ContexteDes } from './contexte-des';

@Injectable()
export class LancerCarnet implements DiceRollerPort {
  private readonly moteur = new HttpDiceRollerAdapter(inject(HttpClient), '/des/api/v1');
  private readonly contexte = inject(ContexteDes);
  private readonly service = inject(AventureService);
  private destination: ReturnType<ContexteDes['cible']> = null;
  readonly erreur = signal('');
  readonly jetActionEnCours = this.contexte.jetActionEnCours;
  private automatiqueLance: string | null = null;
  private controleAction: AbortController | null = null;

  constructor() {
    effect(() => {
      const action = this.contexte.action();
      if (!action) { this.controleAction?.abort(); this.automatiqueLance = null; }
      else if (action.automatique && this.automatiqueLance !== action.id) {
        this.automatiqueLance = action.id;
        void this.lancerAction();
      }
    });
  }

  async lancerAction() {
    const action = this.contexte.action();
    const cible = this.contexte.cible();
    if (!action || action.resultat || action.enCours() || this.jetActionEnCours() ||
        cible?.aventure !== action.aventure || cible.numeroScene !== action.numeroScene) return;
    const controle = new AbortController();
    this.controleAction = controle;
    this.jetActionEnCours.set(true); this.erreur.set('');
    try {
      const resultat = await this.moteur.roll(action.request, controle.signal);
      if (resultat.groups.length !== action.request.groups.length || resultat.groups.some((groupe, i) =>
          groupe.faces !== action.request.groups[i].faces || groupe.values.length !== action.request.groups[i].quantity ||
          groupe.modifier !== 0)) throw new Error('Résultat incompatible.');
      this.contexte.recevoirAction(action.id, resultat);
    } catch {
      if (!controle.signal.aborted) this.erreur.set('Lancer impossible. Réessayez sans perdre votre action.');
    } finally {
      this.controleAction = null; this.jetActionEnCours.set(false);
    }
  }

  roll(request: RollRequest, signal: AbortSignal) {
    // Une navigation peut intervenir entre le départ HTTP et la sortie rolled.
    this.contexte.dernierResultat.set(null);
    this.destination = this.contexte.cible();
    this.erreur.set('');
    return this.moteur.roll(request, signal);
  }

  enregistrer(resultat: RollResult) {
    const cible = this.destination;
    this.destination = null;
    if (!cible) return;
    const groupe = resultat.groups[0];
    this.service
      .enregistrerDes(cible.aventure, {
        id: crypto.randomUUID(),
        numeroScene: cible.numeroScene,
        faces: groupe.faces,
        valeurs: groupe.values,
        modificateur: groupe.modifier,
        total: resultat.total,
      })
      .subscribe({
        next: (vue) => this.contexte.actualiser(cible.aventure, vue),
        error: () =>
          this.erreur.set(
            `Enregistrement du lancer impossible pour la scène ${cible.numeroScene}. Le résultat reste disponible.`,
          ),
      });
  }
}

@Component({
  selector: 'app-lanceur',
  host: { '[class.ouvert]': 'ouvert()' },
  imports: [DiceRoller],
  providers: [
    LancerCarnet,
    { provide: DICE_ROLLER, useExisting: LancerCarnet },
    { provide: DICE_ANIMATION, useClass: NoOpDiceAnimationAdapter },
  ],
  templateUrl: './lanceur.html',
  styleUrl: './lanceur.scss',
})
export class Lanceur {
  readonly lancer = inject(LancerCarnet);
  readonly contexte = inject(ContexteDes);
  readonly cible = this.contexte.cible;
  readonly action = this.contexte.action;
  readonly ouvert = signal(false);
  private readonly vue = inject(ChangeDetectorRef);

  constructor() {
    effect(() => {
      if (this.action()) this.ouvert.set(true);
    });
  }

  annulerAction(id: string) {
    this.contexte.annulerAction(id);
  }

  afficher(ouvert: boolean, focus: HTMLButtonElement) {
    if (!ouvert) this.contexte.dernierResultat.set(null);
    this.ouvert.set(ouvert);
    this.vue.detectChanges();
    focus.focus();
  }
}

