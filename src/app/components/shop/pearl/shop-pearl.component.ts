import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, ParamMap, RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { IArea, IIAP, IShop } from 'skygame-data';
import { DataService } from '@app/services/data.service';
import { IAPService } from '@app/services/iap.service';
import { IapCardComponent, ShopItemListsComponent } from '@app/components/shared/shared-widgets';
import { SectionQuickActionsComponent } from '@app/components/shared/quick-actions/section-quick-actions.component';

const PEARL_VILLAGE_GUID = 'KZhKDPecrX';

@Component({
  selector: 'app-shop-pearl',
  templateUrl: './shop-pearl.component.html',
  styleUrl: './shop-pearl.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIcon, IapCardComponent, ShopItemListsComponent, SectionQuickActionsComponent]
})
export class ShopPearlComponent {
  private readonly _dataService = inject(DataService);
  private readonly _iapService = inject(IAPService);

  readonly area = this._dataService.guidMap.get(PEARL_VILLAGE_GUID) as IArea | undefined;
  readonly iapShops: ReadonlyArray<IShop>;
  readonly igcShops: ReadonlyArray<IShop>;

  readonly highlightIap = signal<string | undefined>(undefined);
  readonly highlightNode = signal<string | undefined>(undefined);

  constructor() {
    const shops = this._dataService.shopConfig.items.filter(s => s.permanent === 'pearl');
    this.iapShops = shops.filter(s => s.iaps?.length);
    this.igcShops = shops.filter(s => s.itemList);

    inject(ActivatedRoute).queryParamMap.subscribe(p => this.onQueryChanged(p));
  }

  private onQueryChanged(p: ParamMap): void {
    this.highlightIap.set(p.get('highlightIap') || undefined);
    this.highlightNode.set(p.get('highlightNode') || undefined);
  }

  togglePurchased(iap: IIAP): void {
    this._iapService.togglePurchased(iap);
  }

  toggleGifted(iap: IIAP): void {
    this._iapService.toggleGifted(iap);
  }
}
