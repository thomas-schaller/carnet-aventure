import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, Injectable, inject, signal } from '@angular/core';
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

  roll(request: RollRequest, signal: AbortSignal) {
    // Une navigation peut intervenir entre le départ HTTP et la sortie rolled.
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
  readonly cible = inject(ContexteDes).cible;
  readonly ouvert = signal(false);
  private readonly vue = inject(ChangeDetectorRef);

  afficher(ouvert: boolean, focus: HTMLButtonElement) {
    this.ouvert.set(ouvert);
    this.vue.detectChanges();
    focus.focus();
  }
}
