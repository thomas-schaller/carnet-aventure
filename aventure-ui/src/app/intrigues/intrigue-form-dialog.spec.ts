import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { IntrigueFormDialog } from './intrigue-form-dialog';
import { AventureStore } from '../aventures/aventure.store';
import { Objectif } from '../common/objectif.model';

const base = 'http://localhost:8081/aventure/aventure-1/objectif';
describe('Intrigue form', () => {
  const dialog = { close: vi.fn(), disableClose: false };
  const store = { loadAll: vi.fn() };
  let http: HttpTestingController;
  async function ouvrir(intrigue?: Objectif) {
    TestBed.configureTestingModule({ imports: [IntrigueFormDialog], providers: [
      provideHttpClient(), provideHttpClientTesting(),
      { provide: MAT_DIALOG_DATA, useValue: { aventureId: 'aventure-1', intrigue } },
      { provide: MatDialogRef, useValue: dialog }, { provide: AventureStore, useValue: store },
    ] });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(IntrigueFormDialog);
    await fixture.whenStable();
    return fixture;
  }
  beforeEach(() => { vi.clearAllMocks(); dialog.disableClose = false; });
  afterEach(() => http?.verify());

  it('creates an active intrigue, blocks blank input and duplicate submissions, and refreshes the list', async () => {
    const fixture = await ouvrir();
    const component = fixture.componentInstance;
    expect(fixture.nativeElement.querySelector('mat-select')).toBeNull();
    component.form.controls.description.setValue('   ');
    component.enregistrer();
    http.expectNone(base);
    component.form.controls.description.setValue('  Trouver le Graal\nÀ Camelot  ');
    component.enregistrer();
    component.enregistrer();
    const request = http.expectOne(base);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ description: 'Trouver le Graal\nÀ Camelot' });
    expect(component.form.disabled).toBe(true);
    expect(dialog.disableClose).toBe(true);
    request.flush(null);
    expect(store.loadAll).toHaveBeenCalledOnce();
    expect(dialog.close).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('prefills an intrigue and saves its new description and status by id', async () => {
    const fixture = await ouvrir({ id: 'intrigue-1', description: 'Trouver le Graal', statut: 'ACTIVE' });
    const component = fixture.componentInstance;
    expect(fixture.nativeElement.querySelector('textarea').value).toBe('Trouver le Graal');
    expect(fixture.nativeElement.querySelector('mat-select')).not.toBeNull();
    component.form.setValue({ description: 'Graal retrouvé', statut: 'RESOLVED' });
    component.enregistrer();
    const request = http.expectOne(`${base}/intrigue-1`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ description: 'Graal retrouvé', statut: 'RESOLVED' });
    request.flush(null);
  });

  it('retains changes after a save error and allows cancellation', async () => {
    const fixture = await ouvrir({ id: 'intrigue-1', description: 'Trouver le Graal', statut: 'ACTIVE' });
    const component = fixture.componentInstance;
    component.form.setValue({ description: 'Graal perdu', statut: 'FAILED' });
    component.enregistrer();
    http.expectOne(`${base}/intrigue-1`).flush(null, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    expect(component.form.getRawValue()).toEqual({ description: 'Graal perdu', statut: 'FAILED' });
    expect(component.form.enabled).toBe(true);
    expect(dialog.disableClose).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeTruthy();
    expect(dialog.close).not.toHaveBeenCalled();
    expect(store.loadAll).not.toHaveBeenCalled();
    const cancel = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.textContent.includes('Annuler')) as HTMLButtonElement;
    cancel.click();
    expect(dialog.close).toHaveBeenCalledOnce();
  });
});
