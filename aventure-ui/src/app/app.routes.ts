import { SceneCreate } from './scenes/scene-create/scene-create';
import { SceneDetails } from './scenes/scene-details/scene-details';
import { Routes } from '@angular/router';
import { AventureList } from './aventures/aventure-list/aventure-list';
import { AventureDetails } from './aventures/aventure-details/aventure-details';

export const routes: Routes = [
  { path: 'univers/:id/personnages', loadComponent: () => import('./univers/personnages-univers-page').then(m => m.PersonnagesUniversPage) },
  { path: 'univers/:id/lieux', loadComponent: () => import('./univers/lieux-page').then(m => m.LieuxPage) },
  { path: 'univers/:id/encyclopedie/articles/:articleId', loadComponent: () => import('./univers/article-encyclopedique').then(m => m.ArticleEncyclopediquePage) },
  { path: 'univers/:id/encyclopedie', loadComponent: () => import('./univers/encyclopedie-page').then(m => m.EncyclopediePage) },
  { path: 'univers/:id', loadComponent: () => import('./univers/presentation-univers').then(m => m.PresentationUnivers) },
  { path: 'univers', loadComponent: () => import('./univers/univers-page').then(m => m.UniversPage) },
  { path: 'aventure/:id/univers', loadComponent: () => import('./univers/association-univers').then(m => m.AssociationUnivers) },
  { path: 'configuration', loadComponent: () => import('./configuration/configuration-page').then(m => m.ConfigurationPage) },
  { path: 'aventure/:id/journal', data: { des: true }, loadComponent: () => import('./journal/journal').then(m => m.Journal) },
  { path: 'aventure/:id/intrigues', loadComponent: () => import('./intrigues/intrigues').then(m => m.Intrigues) },
  { path: 'aventure/:id/personnages', loadComponent: () => import('./personnages/personnages-page').then(m => m.PersonnagesPage) },
  { path: '', component: AventureList },
  { path: 'aventure/:id/scene/nouvelle', data: { des: true }, component: SceneCreate },
  { path: 'aventure/:id/scene/:sceneId', data: { des: true }, component: SceneDetails },
  { path: 'aventure/:id', data: { des: true }, component: AventureDetails},
];
