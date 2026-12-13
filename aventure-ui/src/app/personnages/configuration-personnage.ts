import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GestionPersonnageApi, EtatGestionPersonnage, messageErreur } from './gestion-personnage-api';
@Component({
  selector: 'app-configuration-personnage', imports: [FormsModule],
  template: `<details (toggle)="ouvrir($event)">
    <summary>Gestionnaire de personnages</summary>
    <div class="flex flex-col gap-2 rounded-xl border border-theme bg-surface p-4">
      <label>URL du gestionnaire de personnages<input class="block w-full rounded border border-theme p-2" type="url" [(ngModel)]="url" [disabled]="busy()" placeholder="http://localhost:8082" /></label>
      <p class="text-sm">Adresse commune à toutes les aventures, conservée après redémarrage.</p>
      <button type="button" class="rounded border border-theme p-2" [disabled]="busy() || !url.trim()" (click)="tester()">{{ busy() ? 'Connexion en cours…' : 'Enregistrer et tester la connexion / charger les systèmes' }}</button>
      @if (erreur()) { <p role="alert">{{ erreur() }}</p> }
      @if (etat(); as etat) { <p role="status">{{ etat.message }}</p> }
    </div>
  </details>`,
})
export class ConfigurationPersonnage {
  private api = inject(GestionPersonnageApi); changed = output<void>();
  url = ''; busy = signal(false); erreur = signal(''); etat = signal<EtatGestionPersonnage | null>(null);
  ouvrir(event: Event) { if ((event.target as HTMLDetailsElement).open && !this.etat() && !this.busy()) this.executer(false); }
  tester() { this.executer(true); }
  private executer(enregistrer: boolean) {
    if (this.busy()) return;
    this.busy.set(true); this.erreur.set('');
    (enregistrer ? this.api.configurer(this.url) : this.api.configuration()).subscribe({
      next: etat => { this.etat.set(etat); this.url = etat.url; this.busy.set(false); if (enregistrer) this.changed.emit(); },
      error: erreur => { this.busy.set(false); this.erreur.set(messageErreur(erreur)); },
    });
  }
}
