import { Component, ChangeDetectionStrategy, inject, input, output, effect, computed } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { QuillModule } from 'ngx-quill';
import { AventureStore } from '../../aventures/aventure.store';
import { MaitriseScene, Scene } from '../../common/scene.model';
import { GenerateurMotsStore } from '../../common/generateur-mots.store';
import { MotsOracle } from '../../common/mots-oracle';
import { ChoixTablesMots } from '../../common/journal.model';
import { AventureService } from '../../aventures/aventure.service';
import { switchMap } from 'rxjs';
@Component({
  selector: 'app-scene-form',
  imports: [ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, QuillModule, MotsOracle],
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
  motsBusy = false;
  mots = '';
  maitrise = new FormControl<MaitriseScene | null>(null);
  private service = inject(AventureService);
  private configurationMots = inject(GenerateurMotsStore);
  private tentativeMots: { tables: string; numero: number; id: string } | null = null;
  chaosApres = () => this.maitrise.value ? Math.max(1, Math.min(9, (this.store.selectedAventure()?.chaosFactor ?? 5) + (this.maitrise.value === 'MAITRISEE' ? -1 : 1))) : null;
  private scene = computed(() => this.store.selectedAventure()?.scenes?.find(scene => scene.id === this.sceneId()));

  titre = new FormControl('', { nonNullable: true });
  description = new FormControl('', { nonNullable: true });
  private store = inject(AventureStore);

  constructor() {
    effect(() => {
      const scene = this.sceneId() ? this.scene() : undefined;
      this.titre.setValue(scene?.titre ?? '');
      this.description.setValue(scene?.description ?? '');
      this.maitrise.setValue(scene?.maitrise ?? null);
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

  genererMots(tables: ChoixTablesMots) {
    const aventureId = this.store.selectedAventure()?.id;
    if (!aventureId || this.saving || this.motsBusy) return;
    const empreinte = JSON.stringify(tables);
    this.motsBusy = true; this.error = '';
    this.service.getJournal(aventureId).pipe(switchMap(vue => {
      if (this.tentativeMots?.tables !== empreinte || this.tentativeMots?.numero !== vue.numeroScene) {
        this.tentativeMots = { tables: empreinte, numero: vue.numeroScene, id: crypto.randomUUID() };
      }
      return this.service.ajouterJournal(aventureId, { id: this.tentativeMots.id, numeroScene: vue.numeroScene,
        type: 'MOTS', ...tables, contexteMots: 'INITIALISATION' });
    })).subscribe({
      next: vue => {
        const entree = vue.entrees.find(e => e.id === this.tentativeMots?.id);
        if (entree) {
          this.mots = entree.contenu;
          const texte = entree.contenu.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
          this.description.setValue((this.description.value ?? '') + '<p>' + texte + '</p>');
        }
        this.motsBusy = false; this.tentativeMots = null;
      },
      error: error => { this.motsBusy = false; if (error.status >= 500) this.configurationMots.signalerIndisponibilite('Générateur indisponible. Testez la connexion pour actualiser les tables.'); this.error = 'Impossible de générer des mots. Votre description est conservée.'; },
    });
  }

  submit() {
    if (this.saving || this.motsBusy) return;
    if (!this.sceneId() && !this.maitrise.value) {
      this.error = 'Indiquez le degré de maîtrise de la scène par les PJ.';
      return;
    }
    const original = this.sceneId() ? this.scene() : undefined;
    if (this.sceneId() && !original) {
      this.error = 'Scène introuvable.';
      return;
    }
    const scene: Scene = {
      ...original,
      ...(!this.sceneId() ? { maitrise: this.maitrise.value } : {}),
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
