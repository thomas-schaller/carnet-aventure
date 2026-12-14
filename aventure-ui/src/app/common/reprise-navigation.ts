import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';
import { NavigationError } from '@angular/router';

const CLE_REPRISE = 'carnet:reprise-module';
const DELAI_REPRISE = 60_000;

/** Un onglet ancien peut référencer des modules retirés lors d'un déploiement. */
@Injectable({ providedIn: 'root' })
export class RepriseNavigation {
  private document = inject(DOCUMENT);
  cible = signal<string | null>(null);

  traiter(evenement: NavigationError) {
    const erreur: unknown = evenement.error;
    const message = erreur instanceof Error ? erreur.message : String(erreur);
    if (!/Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading (?:CSS )?chunk .+ failed/i.test(message)) return;
    const cible = new URL(evenement.url.replace(/^\//, ''), this.document.baseURI);
    if (cible.origin !== this.document.location.origin) return;
    this.cible.set(cible.href);
    try {
      const stockage = this.document.defaultView?.sessionStorage;
      if (!stockage) return;
      const derniere = Number(stockage.getItem(CLE_REPRISE));
      if (derniere && Date.now() - derniere < DELAI_REPRISE) return;
      stockage.setItem(CLE_REPRISE, String(Date.now()));
    } catch { return; } // Sans garde persistante, proposer le rechargement manuel.
    this.recharger();
  }

  recharger() {
    const cible = this.cible();
    if (cible) this.document.defaultView?.location.assign(cible);
  }
}
