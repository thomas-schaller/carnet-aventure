import { Personnage } from '../../common/personnage.model';
import { PassagesVue } from '../../narration/passages-vue';
import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { Scene } from '../../common/scene.model';

@Component({
  selector: 'app-scene-card',
  imports: [MatCardModule, RouterLink, PassagesVue],
  templateUrl: './scene-card.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './scene-card.scss',
})
export class SceneCard {
  personnages = input<readonly Personnage[]>([]);
  scene = input.required<Scene>();
}
