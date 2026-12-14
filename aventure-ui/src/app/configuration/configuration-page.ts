import { Component, inject } from '@angular/core';
import { ConfigurationPersonnage } from './configuration-personnage';
import { ConfigurationMots } from './configuration-mots';
import { SystemesJeuStore } from '../common/systemes-jeu.store';

@Component({
  selector: 'app-configuration-page',
  imports: [ConfigurationPersonnage, ConfigurationMots],
  templateUrl: './configuration-page.html',
})
export class ConfigurationPage {
  readonly systemes = inject(SystemesJeuStore);
}
