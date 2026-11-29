import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AventureStore } from '../../aventures/aventure.store';
import { SceneForm } from '../scene-form/scene-form';

@Component({
  selector: 'app-scene-create',
  imports: [SceneForm],
  template: '<app-scene-form (saved)="back()" (cancelled)="back()" />',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class SceneCreate {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private store = inject(AventureStore);
  aventureId = this.route.snapshot.paramMap.get('id')!;

  ngOnInit() {
    this.store.select(this.aventureId);
  }

  back() {
    this.router.navigate(['/aventure', this.aventureId]);
  }
}
