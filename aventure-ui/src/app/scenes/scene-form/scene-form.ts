import { Component, ChangeDetectorRef, ChangeDetectionStrategy, inject, input, output, effect, computed } from '@angular/core';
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
  imageError = '';
  readingImage = false;
  private imageReader?: FileReader;
  private scene = computed(() => this.store.selectedAventure()?.scenes?.find(scene => scene.id === this.sceneId()));

  titre = new FormControl('', { nonNullable: true });
  description = new FormControl('', { nonNullable: true });
  image = new FormControl<string | null>(null);
  private store = inject(AventureStore);
  private changeDetector = inject(ChangeDetectorRef);

  constructor() {
    effect(() => {
      const scene = this.sceneId() ? this.scene() : undefined;
      this.titre.setValue(scene?.titre ?? '');
      this.description.setValue(scene?.description ?? '');
      this.image.setValue(scene?.image ?? null);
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

  importImage(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || this.saving) return;
    this.imageReader?.abort();
    this.readingImage = false;
    this.imageError = '';
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      this.imageError = 'Choisissez une image PNG, JPEG, WebP ou GIF.';
      return;
    }
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      this.imageError = 'L’image doit faire entre 1 octet et 5 Mo.';
      return;
    }
    this.readingImage = true;
    const reader = this.imageReader = new FileReader();
    reader.onload = () => {
      this.image.setValue(reader.result as string);
      this.readingImage = false;
      this.changeDetector.markForCheck();
    };
    reader.onerror = () => {
      this.imageError = 'Impossible de lire cette image. Veuillez réessayer.';
      this.readingImage = false;
      this.changeDetector.markForCheck();
    };
    reader.readAsDataURL(file);
  }

  removeImage() {
    this.image.setValue(null);
    this.imageError = '';
  }

  ngOnDestroy() {
    this.imageReader?.abort();
  }

  submit() {
    if (this.saving || this.readingImage) return;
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
      image: this.image.value,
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
