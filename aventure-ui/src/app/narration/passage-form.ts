import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PassageNarratif } from '../common/passage-narratif.model';
import { Personnage } from '../common/personnage.model';
import { AventureService } from '../aventures/aventure.service';
import { PassageVue } from './passage-vue';

@Component({
  selector: 'app-passage-form',
  imports: [FormsModule, PassageVue],
  template: `
    <fieldset [disabled]="disabled() || creationInconnu()" class="passage-form">
      <legend>Écrire du texte, un dialogue ou une description</legend>
      <label>Type de passage
        <select [(ngModel)]="type" [ngModelOptions]="{standalone: true}">
          <option value="TEXTE">Texte du récit / combat</option><option value="DIALOGUE">Dialogue</option><option value="DESCRIPTION">Description</option>
        </select>
      </label>
      @if (type === 'DIALOGUE') {
        <label>Personnage qui parle
          <select [(ngModel)]="personnageId" [ngModelOptions]="{standalone: true}">
            <option value="">Choisir un personnage</option>
            @if (aventureId()) { <option value="__inconnu__">Nouveau personnage inconnu…</option> }
            @for (p of personnages(); track p.id) {
              <option [value]="p.id">{{ p.name || 'Inconnu' }} — {{ p.estJoueur ? 'PJ' : 'PNJ' }}{{ p.name === 'Inconnu' ? ' · ' + (p.description || 'Sans description').slice(0, 60) : '' }}</option>
            }
          </select>
        </label>
        @if (personnageId === '__inconnu__') {
          <label>Repère pour reconnaître cet inconnu (facultatif)
            <input [(ngModel)]="descriptionInconnu" [ngModelOptions]="{standalone:true}" maxlength="2000" placeholder="Ex. Le voyageur encapuchonné" />
          </label>
          <p>Il apparaîtra comme « Inconnu ». Vous pourrez le nommer et ajouter son portrait dans Personnages.</p>
          <button type="button" (click)="creerInconnu()">Créer ce personnage inconnu</button>
        }
        @if (creationInconnu()) { <p role="status">Création du personnage inconnu…</p> }
      }
      <label>{{ type === 'DIALOGUE' ? 'Paroles du personnage' : type === 'TEXTE' ? 'Texte du récit ou du combat' : 'Description du lieu, de la personne, du bâtiment ou de l’objet' }}
        <textarea [(ngModel)]="texte" [ngModelOptions]="{standalone: true}" rows="10" maxlength="10000"></textarea>
      </label>
      @if (type === 'DESCRIPTION') {
        <label>Image facultative (PNG, JPEG ou WebP, 5 Mo maximum)
          <input #fichier type="file" accept="image/png,image/jpeg,image/webp" (change)="chargerImage($event); fichier.value = ''" />
        </label>
        @if (image) { <button type="button" (click)="image = null">Retirer l’image</button> }
      }
      @if (erreur()) { <p role="alert">{{ erreur() }}</p> }
      @if (texte.trim() && (type !== 'DIALOGUE' || (personnageId && personnageId !== '__inconnu__'))) {
        <app-passage-vue [passage]="apercu()" [personnages]="personnages()" />
      }
      <div><button type="button" [disabled]="disabled() || lectureImage() || !texte.trim() || (type === 'DIALOGUE' && (!personnageId || personnageId === '__inconnu__'))" (click)="ajouter()">Ajouter {{ type === 'DIALOGUE' ? 'le dialogue' : type === 'TEXTE' ? 'le texte' : 'la description' }}</button></div>
    </fieldset>
  `,
  styles: [`
    .passage-form { display: flex; flex-direction: column; gap: 1rem; min-width: 0; padding: 1rem; border: 1px solid var(--mat-sys-outline-variant); border-radius: .7rem; }
    label { display: flex; flex-direction: column; gap: .35rem; }
    textarea, select, button { padding: .65rem; border: 1px solid var(--mat-sys-outline); border-radius: .5rem; background: var(--mat-sys-surface-container-lowest); color: var(--mat-sys-on-surface); max-width: 100%; }
    textarea { resize: vertical; width: 100%; min-height: 15rem; box-sizing: border-box; }
    input { padding: .65rem; border: 1px solid var(--mat-sys-outline); border-radius: .5rem; }
    button { cursor: pointer; } button:disabled { opacity: .5; cursor: default; }
  `],
})
export class PassageForm {
  private service = inject(AventureService);
  aventureId = input('');
  personnageCree = output<Personnage>();
  creationInconnu = signal(false);
  descriptionInconnu = '';
  creerInconnu() {
    if (!this.aventureId() || this.disabled() || this.creationInconnu()) return;
    this.creationInconnu.set(true); this.erreur.set('');
    const description = this.descriptionInconnu.trim();
    this.service.creerInconnu(this.aventureId(), description).subscribe({
      next: id => {
        this.personnageCree.emit({ id, name: 'Inconnu', description, historique: '', inventaire: [], estJoueur: false });
        this.personnageId = id; this.creationInconnu.set(false); this.descriptionInconnu = '';
      },
      error: () => { this.creationInconnu.set(false); this.erreur.set('Impossible de créer cet inconnu. Vos paroles sont conservées.'); },
    });
  }
  personnages = input<readonly Personnage[]>([]);
  disabled = input(false);
  resetVersion = input(0);
  passageAjoute = output<PassageNarratif>();
  type: PassageNarratif['type'] | 'TEXTE' = 'DIALOGUE';
  personnageId = ''; texte = ''; image: string | null = null;
  erreur = signal(''); lectureImage = signal(false);
  private lecture = 0;
  constructor() {
    effect(() => { this.resetVersion(); this.texte = ''; this.image = null; this.erreur.set(''); this.lecture++; this.lectureImage.set(false); });
  }
  apercu(): PassageNarratif {
    return { id: 'apercu', type: this.type === 'TEXTE' ? 'DESCRIPTION' : this.type, texteLibre: this.type === 'TEXTE', texte: this.texte.trim(), personnageId: this.type === 'DIALOGUE' ? this.personnageId : null,
      nom: this.personnages().find(p => p.id === this.personnageId)?.name || 'Inconnu', image: this.type === 'DESCRIPTION' ? this.image : null };
  }
  ajouter() {
    if (this.disabled() || this.lectureImage() || !this.texte.trim() || (this.type === 'DIALOGUE' && (!this.personnageId || this.personnageId === '__inconnu__'))) return;
    this.passageAjoute.emit({ ...this.apercu(), id: crypto.randomUUID() });
  }
  chargerImage(event: Event) {
    const fichier = (event.target as HTMLInputElement).files?.[0];
    if (!fichier || this.disabled()) return;
    const lecture = ++this.lecture;
    this.erreur.set('');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(fichier.type) || fichier.size > 5 * 1024 * 1024) {
      this.erreur.set('Choisissez une image PNG, JPEG ou WebP de 5 Mo maximum.'); this.lectureImage.set(false); return;
    }
    this.lectureImage.set(true);
    const lecteur = new FileReader();
    lecteur.onload = () => { if (lecture !== this.lecture) return; this.image = String(lecteur.result); this.lectureImage.set(false); };
    lecteur.onerror = () => { if (lecture !== this.lecture) return; this.erreur.set('Impossible de lire cette image.'); this.lectureImage.set(false); };
    lecteur.readAsDataURL(fichier);
  }
}
