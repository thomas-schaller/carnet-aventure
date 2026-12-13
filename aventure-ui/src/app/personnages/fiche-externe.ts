import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Personnage } from '../common/personnage.model';
import { SystemeJeu } from '../common/systeme-jeu.model';
import { GestionPersonnageApi, Creation, Guide, Lien, messageErreur } from './gestion-personnage-api';
import { ChampFiche } from './champ-fiche';
import { ValeurFiche } from './valeur-fiche';

@Component({
  selector: 'app-fiche-externe', imports: [FormsModule, ChampFiche, ValeurFiche],
  template: `<section class="flex flex-col gap-4" aria-label="Fiche de personnage">
    <h3 class="text-xl">Fiche de {{ personnage().name }}</h3>
    @if (erreur()) { <p role="alert">{{ erreur() }}</p><button type="button" (click)="charger()" [disabled]="busy()">Réessayer le chargement</button> }
    @if (busy()) { <p role="status">Échange avec le gestionnaire de personnages…</p> }
    @if (creation(); as creation) {
      <p>{{ creation.name }} — {{ creation.status === 'FINALIZED' ? 'Fiche finalisée' : 'Création en cours' }}</p>
      @if (!rattachee()) {
        <p>Cette création existe dans le gestionnaire. Rattachez-la pour la retrouver dans cette aventure.</p>
        <button type="button" [disabled]="busy()" (click)="rattacher(creation.id)">Rattacher la création</button>
      }
      @if (creation.status === 'FINALIZED') {
        <p>La fiche finalisée est consultable. La modification après finalisation n’est pas encore proposée par le gestionnaire.</p>
        @if (fiche(); as fiche) { <app-valeur-fiche [value]="fiche" /> }
      } @else {
        @if (guide(); as guide) {
          <details><summary>Options et règles de création</summary><app-valeur-fiche [value]="guide.options" /></details>
          <details><summary>Choix déjà enregistrés</summary><app-valeur-fiche [value]="creation.data" /></details>
          @for (limitation of guide.limitations; track $index) { <p class="text-sm text-muted">{{ limitation }}</p> }
          <label>Étape de création
            <select class="block w-full rounded border border-theme p-2" [ngModel]="actionId()" (ngModelChange)="choisirAction($event)" [disabled]="busy()">
              <option value="">Choisir une étape…</option>
              @for (action of actions(); track action.id) {
                <option [value]="action.id">{{ creation.nextActionIds.includes(action.id) ? '→ ' : '' }}{{ action.label }}</option>
              }
            </select>
          </label>
          @if (action(); as action) {
            <form (submit)="$event.preventDefault(); executer()" class="flex flex-col gap-3">
              @if (action.requestSchema; as schema) {
                <app-champ-fiche [schema]="schema" [label]="action.label" [value]="saisie()" [disabled]="busy()" (valueChange)="saisie.set($any($event))" />
              }
              <button type="submit" class="rounded border border-theme p-2" [disabled]="busy() || action.available === false">{{ action.label }}</button>
            </form>
          }
        }
      }
    } @else if (guide()) {
      <label>Nom sur la fiche<input class="block w-full rounded border border-theme p-2" [(ngModel)]="nom" [disabled]="busy()" /></label>
      <button type="button" class="rounded border border-theme p-2" (click)="creer()" [disabled]="busy() || !nom.trim()">Commencer la création</button>
      <h4>Rattacher une création ou une fiche existante</h4>
      <label>Personnage du gestionnaire<select class="block w-full rounded border border-theme p-2" [(ngModel)]="choixExistant" [disabled]="busy()">
        <option value="">Choisir…</option>
        @for (existante of existantes(); track existante.id) { <option [value]="existante.id">{{ existante.name }} — {{ existante.status === 'FINALIZED' ? 'Finalisée' : 'En création' }}</option> }
      </select></label>
      @if (suite()) { <button type="button" [disabled]="busy()" (click)="chargerSuite()">Charger les suivantes</button> }
      <button type="button" class="rounded border border-theme p-2" [disabled]="busy() || !choixExistant" (click)="rattacher(choixExistant)">Rattacher la fiche sélectionnée</button>
    }
    <button type="button" class="rounded border border-theme p-2" [disabled]="busy()" (click)="fermer()">Retour aux personnages</button>
  </section>`,
})
export class FicheExterne {
  aventureId = input.required<string>(); personnage = input.required<Personnage>(); systeme = input.required<SystemeJeu>();
  saved = output<void>(); cancelled = output<void>(); private api = inject(GestionPersonnageApi);
  busy = signal(false); erreur = signal(''); creation = signal<Creation | null>(null); guide = signal<Guide | null>(null);
  fiche = signal<unknown>(null); existantes = signal<Creation[]>([]); actionId = signal(''); saisie = signal<Record<string, unknown>>({});
  rattachee = signal(false); suite = signal(false); nom = ''; choixExistant = ''; private modifiee = false;
  private listeLien: Lien | null = null; private offset = 0;
  actions = computed(() => {
    const courantes = this.creation()?.actions ?? {};
    return Object.values(this.guide()?.actions ?? {}).filter(a => a.id !== 'create' && courantes[a.id]).map(a => ({ ...a, ...courantes[a.id], requestSchema: a.requestSchema }));
  });
  action = computed(() => this.actions().find(a => a.id === this.actionId()));
  constructor() { effect(() => { this.personnage(); this.aventureId(); this.systeme(); untracked(() => this.charger()); }); }
  private contexte() { return { aventure: this.aventureId(), personnage: this.personnage().id! }; }
  private appeler<T>(lien: Lien, body?: unknown) { return firstValueFrom(this.api.appeler<T>(lien, body, this.contexte())); }
  async charger() {
    if (this.busy()) return;
    this.busy.set(true); this.erreur.set(''); this.nom = this.personnage().name;
    try {
      const reference = this.personnage().referenceFiche;
      if (reference) {
        this.rattachee.set(true);
        await this.recevoir(await this.appeler<Creation>({ href: `/api/v1/character-creations/${reference.id}`, method: 'GET' }));
      } else if (this.creation()) {
        await this.recevoir(await this.appeler<Creation>(this.creation()!.links['self']));
      } else {
        const accueil = await this.appeler<{ links: Record<string, Lien> }>({ href: '/api/v1', method: 'GET' });
        const guides = await this.appeler<Guide[]>(accueil.links['systems']);
        const identifiant = this.systeme() === 'DND_5E_2024' ? 'DND_2024' : 'THE_ONE_RING_2E';
        const guide = guides.find(g => g.system === identifiant);
        if (!guide) {
          this.erreur.set('Ce système n’est pas disponible sur le gestionnaire.');
          return;
        }
        this.guide.set(guide); this.listeLien = guide.links['creations']; this.offset = 0;
        await this.lister(false);
      }
    } catch (erreur) { this.erreur.set(messageErreur(erreur)); }
    finally { this.busy.set(false); }
  }
  private async lister(ajouter: boolean) {
    if (!this.listeLien) return;
    const separateur = this.listeLien.href.includes('?') ? '&' : '?';
    const page = await this.appeler<{ items: Creation[]; limit: number }>({ ...this.listeLien, href: `${this.listeLien.href}${separateur}offset=${this.offset}&limit=20` });
    this.existantes.set(ajouter ? [...this.existantes(), ...page.items] : page.items);
    this.suite.set(page.items.length === 20); this.offset += page.items.length;
  }
  async chargerSuite() { await this.operation(() => this.lister(true)); }
  private async recevoir(creation: Creation) {
    this.creation.set(creation);
    if (creation.status === 'FINALIZED') {
      this.actionId.set(''); this.fiche.set(await this.appeler(creation.links['sheet']));
    } else {
      this.guide.set(await this.appeler<Guide>(creation.links['guide']));
      this.choisirAction(creation.nextActionIds[0] ?? '');
    }
  }
  choisirAction(id: string) { this.actionId.set(id); this.saisie.set({ ...(this.action()?.defaults ?? {}) }); }
  async creer() {
    await this.operation(async () => {
      const action = this.guide()!.actions['create'];
      const creation = await this.appeler<Creation>(action, { ...action.defaults, name: this.nom.trim() });
      this.creation.set(creation); this.modifiee = true;
      // Conserver l'identifiant même si le rattachement échoue : une reprise ne recrée pas la fiche.
      await firstValueFrom(this.api.rattacher(this.aventureId(), this.personnage().id!, creation.id));
      this.rattachee.set(true); await this.recevoir(creation);
    });
  }
  async rattacher(id: string) {
    await this.operation(async () => {
      await firstValueFrom(this.api.rattacher(this.aventureId(), this.personnage().id!, id));
      this.rattachee.set(true); this.modifiee = true;
      await this.recevoir(await this.appeler<Creation>({ href: `/api/v1/character-creations/${id}`, method: 'GET' }));
    });
  }
  async executer() {
    const action = this.action(); if (!action || action.available === false) return;
    const body = { ...this.saisie(), ...action.defaults };
    await this.operation(async () => {
      await this.appeler(action, body); this.modifiee = true;
      await this.recevoir(await this.appeler<Creation>(this.creation()!.links['self']));
    });
    // Une erreur conserve les saisies ; une actualisation explicite recharge la version en cas de conflit.
  }
  fermer() { if (this.modifiee) this.saved.emit(); else this.cancelled.emit(); }
  private async operation(action: () => Promise<void>) {
    if (this.busy()) return;
    this.busy.set(true); this.erreur.set('');
    try { await action(); } catch (erreur) { this.erreur.set(messageErreur(erreur)); } finally { this.busy.set(false); }
  }
}
