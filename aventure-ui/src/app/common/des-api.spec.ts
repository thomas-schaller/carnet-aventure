import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { DesApi } from './des-api';

describe('Tirage configurable hors journal', () => {
  beforeEach(() => TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  }));
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('transmet les groupes au Dice Roller et restitue uniquement les valeurs brutes', async () => {
    const http = TestBed.inject(HttpTestingController);
    const resultat = firstValueFrom(TestBed.inject(DesApi).tirerTest([{ faces: 8, quantity: 2 }]));
    const requete = http.expectOne('/des/api/v1/rolls');
    expect(requete.request.body.groups).toEqual([{ faces: 8, quantity: 2, modifier: 0 }]);
    requete.flush({ groups: [{ faces: 8, values: [2, 7], modifier: 0, total: 9 }], total: 9 });
    expect(await resultat).toEqual([[2, 7]]);
  });

  it('refuse un résultat incompatible', async () => {
    const http = TestBed.inject(HttpTestingController);
    const resultat = firstValueFrom(TestBed.inject(DesApi).tirerTest([{ faces: 8, quantity: 2 }]));
    http.expectOne('/des/api/v1/rolls').flush({ groups: [{ faces: 6, values: [2, 3], modifier: 0, total: 5 }], total: 5 });
    await expect(resultat).rejects.toThrow();
  });
});
