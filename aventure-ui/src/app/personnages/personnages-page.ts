import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AventureStore } from '../aventures/aventure.store';
import { Personnages } from './personnages';

@Component({
  selector: 'app-personnages-page',
  imports: [Personnages],
  template: `<app-personnages />`,
})
export class PersonnagesPage {
  id = inject(ActivatedRoute).snapshot.params['id'];
  constructor() { inject(AventureStore).select(this.id); }
}
