import { Component, ChangeDetectionStrategy, inject, input, output, effect, computed } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { QuillModule } from 'ngx-quill';
import { AventureStore } from '../../aventures/aventure.store';
import { Scene } from '../../common/scene.model';
@Component({
  selector: 'app-scene-form',
  imports: [ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, QuillModule],
  templateUrl: './scene-form.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './scene-form.scss',
})
export class SceneForm {
  sceneId = input<string>();
  saved = output<void>();
  cancelled = output<void>();
  saving = false;
  error = '';
  private scene = computed(() => this.store.selectedAventure()?.scenes?.find(scene => scene.id === this.sceneId()));

  titre = new FormControl('', { nonNullable: true });
  description = new FormControl('', { nonNullable: true });
  private store = inject(AventureStore);

  constructor() {
    effect(() => {
      const scene = this.sceneId() ? this.scene() : undefined;
      this.titre.setValue(scene?.titre ?? '');
      this.description.setValue(scene?.description ?? '');
    });
  }

  editorModules = {
    toolbar: [
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      [{ 'header': [1, 2, 3, false] }],
      ['clean'],
      ['link', 'image']
    ]
  };

  submit() {
    if (this.saving) return;
    const original = this.sceneId() ? this.scene() : undefined;
    if (this.sceneId() && !original) {
      this.error = 'Scène introuvable.';
      return;
    }
    const scene: Scene = {
      ...original,
      titre: this.titre.value,
      description: this.description.value,
      numeroScene: original?.numeroScene ?? 1,
    };
    this.saving = true;
    this.error = '';
    const request = this.sceneId() ? this.store.updateScene(scene) : this.store.addScene(scene);
    request.subscribe({
      next: () => {
        this.saving = false;
        this.saved.emit();
      },
      error: () => {
        this.saving = false;
        this.error = 'Impossible d’enregistrer la scène. Veuillez réessayer.';
      },
    });
  }
}
