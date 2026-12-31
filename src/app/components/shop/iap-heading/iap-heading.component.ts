import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IShop } from 'skygame-data';

@Component({
  selector: 'app-iap-heading',
  imports: [CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 class="atmos-section__title atmos-section__title--lg">In-App Purchases</h2>
    @if (total() !== undefined) {
      <span class="atmos-pill">Listed total {{ total() | currency:'USD' }}</span>
    }
  `,
  styles: `:host { display: flex; align-items: center; flex-wrap: wrap; gap: 0.5rem; }`
})
export class IapHeadingComponent {
  readonly shops = input.required<ReadonlyArray<IShop>>();

  readonly total = computed(() => {
    const packs = this.shops().flatMap(shop => shop.iaps ?? []);
    if (!packs.length) { return undefined; }

    let cents = 0;
    for (const pack of packs) {
      // Don't show a partial sum when a pack hasn't been priced yet.
      if (pack.price === undefined || !Number.isFinite(pack.price)) { return undefined; }
      cents += Math.round(pack.price * 100);
    }
    return cents / 100;
  });
}
