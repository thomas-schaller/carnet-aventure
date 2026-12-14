import { Component, computed, input } from '@angular/core';
import { libelleChamp } from './gestion-personnage-api';
@Component({
  selector: 'app-valeur-fiche',
  template: `@if (champs(); as champs) {
      <dl class="grid gap-2">@for (champ of champs; track champ[0]) {
        <div><dt class="font-semibold">{{ libelle(champ[0]) }}</dt><dd class="ml-3"><app-valeur-fiche [value]="champ[1]" [labels]="labels()" /></dd></div>
      }</dl>
    } @else if (liste(); as liste) {
      <ul class="ml-4 list-disc">@for (element of liste; track $index) { <li><app-valeur-fiche [value]="element" [labels]="labels()" /></li> }</ul>
    } @else { <span class="whitespace-pre-wrap">{{ texte() }}</span> }`,
})
export class ValeurFiche {
  value = input<unknown>(); labels = input<Record<string, string>>({});
  libelle = (nom: string) => this.labels()[nom] ?? libelleChamp(nom);
  champs = computed(() => this.value() && typeof this.value() === 'object' && !Array.isArray(this.value()) ? Object.entries(this.value() as Record<string, unknown>).filter(([nom]) => !['id', 'version', 'links', 'actions'].includes(nom)) : null);
  liste = computed(() => Array.isArray(this.value()) ? this.value() as unknown[] : null);
  texte = computed(() => this.value() === true ? 'Oui' : this.value() === false ? 'Non' : this.value() == null ? '—' : typeof this.value() === 'string' ? this.labels()[this.value() as string] ?? libelleChamp(this.value() as string, true) : String(this.value()));
}
