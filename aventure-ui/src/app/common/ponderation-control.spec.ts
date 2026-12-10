import { TestBed } from '@angular/core/testing';
import { PonderationControl } from './ponderation-control';

describe('PonderationControl', () => {
  it('shows the weight with bars and constrains both buttons to 1 through 3', async () => {
    const fixture = TestBed.createComponent(PonderationControl);
    fixture.componentRef.setInput('label', 'Arthur');
    const changed = vi.fn();
    fixture.componentInstance.valueChange.subscribe(changed);
    await fixture.whenStable();
    const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    expect(buttons[0].disabled).toBe(true);
    expect(fixture.nativeElement.querySelectorAll('.bg-emerald-400').length).toBe(1);
    buttons[1].click();
    expect(changed).toHaveBeenLastCalledWith(2);
    fixture.componentRef.setInput('value', 3);
    await fixture.whenStable();
    expect(buttons[1].disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('3/3');
    expect(fixture.nativeElement.querySelectorAll('.bg-emerald-400').length).toBe(3);
    buttons[0].click();
    expect(changed).toHaveBeenLastCalledWith(2);
    fixture.componentRef.setInput('disabled', true);
    await fixture.whenStable();
    expect(buttons[0].disabled).toBe(true);
    expect(buttons[1].disabled).toBe(true);
    changed.mockClear();
    fixture.componentInstance.changer(-1);
    expect(changed).not.toHaveBeenCalled();
  });
});
