import { SceneCreate } from './scenes/scene-create/scene-create';
import { SceneDetails } from './scenes/scene-details/scene-details';
import { Routes } from '@angular/router';
import { AventureList } from './aventures/aventure-list/aventure-list';
import { AventureDetails } from './aventures/aventure-details/aventure-details';

export const routes: Routes = [
  { path: 'configuration', loadComponent: () => import('./configuration/configuration-page').then(m => m.ConfigurationPage) },
  { path: 'aventure/:id/journal', loadComponent: () => import('./journal/journal').then(m => m.Journal) },
  { path: 'aventure/:id/intrigues', loadComponent: () => import('./intrigues/intrigues').then(m => m.Intrigues) },
  { path: 'aventure/:id/personnages', loadComponent: () => import('./personnages/personnages-page').then(m => m.PersonnagesPage) },
  { path: '', component: AventureList },
  { path: 'aventure/:id/scene/nouvelle', component: SceneCreate },
  { path: 'aventure/:id/scene/:sceneId', component: SceneDetails },
  { path: 'aventure/:id', component: AventureDetails},
];
