import { TestBed } from '@angular/core/testing';
import { IapHeadingComponent } from './iap-heading.component';

describe('In-app purchase heading', () => {
  it('totals listed packs across shops, including returning, owned and gifted packs', () => {
    const fixture = TestBed.createComponent(IapHeadingComponent);
    fixture.componentRef.setInput('shops', [
      { iaps: [{ price: 4.99 }, { price: 9.99, bought: true }] },
      { iaps: [{ price: 0.99, returning: true, gifted: true }] }
    ]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Listed total $15.97');
  });

  it('refreshes with the page and distinguishes a zero price from a missing price', () => {
    const fixture = TestBed.createComponent(IapHeadingComponent);
    const render = (iaps: { price?: number }[]) => {
      fixture.componentRef.setInput('shops', [{ iaps }]);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('h2').textContent).toBe('In-App Purchases');
      return fixture.nativeElement.querySelector('.atmos-pill')?.textContent;
    };
    expect(render([{ price: 0 }])).toBe('Listed total $0.00');
    expect(render([{ price: 4.99 }, {}])).toBeUndefined();
    expect(render([])).toBeUndefined();
  });
});
