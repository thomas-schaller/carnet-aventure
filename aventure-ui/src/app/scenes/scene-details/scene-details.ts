import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { AventureStore } from '../../aventures/aventure.store';
import { PassagesVue } from '../../narration/passages-vue';
import { SceneForm } from '../scene-form/scene-form';

@Component({
  selector: 'app-scene-details',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatCardModule, SceneForm, PassagesVue],
  templateUrl: './scene-details.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class SceneDetails {
  private route = inject(ActivatedRoute);
  private params = toSignal(this.route.paramMap, { initialValue: this.route.snapshot.paramMap });
  store = inject(AventureStore);
  aventureId = computed(() => this.params().get('id')!);
  sceneId = computed(() => this.params().get('sceneId')!);
  editing = signal(false);
  private scenes = computed(() => [...(this.store.selectedAventure()?.scenes ?? [])]
    .sort((a, b) => a.numeroScene - b.numeroScene));
  private index = computed(() => this.scenes().findIndex(scene => scene.id === this.sceneId()));
  scene = computed(() => this.scenes()[this.index()]);
  previous = computed(() => this.scenes()[this.index() - 1]);
  next = computed(() => this.index() >= 0 ? this.scenes()[this.index() + 1] : undefined);

  constructor() {
    effect(() => {
      this.params();
      this.editing.set(false);
      this.store.select(this.aventureId());
    });
  }
}
