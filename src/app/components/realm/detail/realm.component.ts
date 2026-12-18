import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, ParamMap, RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { CostHelper } from '@app/helpers/cost-helper';
import { TreeHelper } from '@app/helpers/tree-helper';
import { NodeHelper } from '@app/helpers/node-helper';
import { SubscriptionBag } from '@app/helpers/subscription-bag';
import { DataService } from '@app/services/data.service';
import { EventService } from '@app/services/event.service';
import { TitleService } from '@app/services/title.service';
import { PercentagePipe } from '@app/pipes/percentage.pipe';
import { SpiritTypeIconComponent } from '@app/components/spirit/type-icon/spirit-type-icon.component';
import { SpiritTreeComponent } from '@app/components/spirit/spirit-tree/spirit-tree.component';
import { RealmConstellationComponent } from '../constellation/realm-constellation.component';
import { SectionQuickActionsComponent } from '@app/components/shared/quick-actions/section-quick-actions.component';
import { FeatureCardComponent, IFeatureLink } from '../../dashboard/feature-card.component';
import { IArea, ICost, INode, IRealm, ISpirit, ISpiritTree, ItemType } from 'skygame-data';

interface IProgressGroup {
  title: string;
  cost: ICost;
  spent: ICost;
  remaining: ICost;
  pct: ICost;
}

interface ISpiritEntry {
  spirit: ISpirit;
  tree: ISpiritTree;
}

@Component({
  selector: 'app-realm',
  templateUrl: './realm.component.html',
  styleUrl: './realm.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink, MatIcon, SpiritTypeIconComponent, SpiritTreeComponent,
    RealmConstellationComponent, SectionQuickActionsComponent, PercentagePipe,
    FeatureCardComponent
  ]
})
export class RealmComponent implements OnInit, OnDestroy {
  @ViewChild('divSpiritTrees', { static: false }) divSpiritTrees?: ElementRef<HTMLElement>;
  @ViewChild('sectionAreas', { static: false }) sectionAreas?: ElementRef<HTMLElement>;

  realm!: IRealm;
  highlightTree?: string;

  areaLinks(area: IArea): ReadonlyArray<IFeatureLink> {
    const links: Array<IFeatureLink> = [
      { icon: 'dashboard', label: 'Overview', link: `/area/${area.guid}` }
    ];
    if (area.mapData?.position) {
      links.push({ icon: 'location_on', label: 'View on map', link: '/realm', queryParams: { map: '3', area: area.guid } });
    }
    return links;
  }

  spirits: Array<ISpiritEntry> = [];
  spiritCount = 0;
  seasonSpiritCount = 0;
  seasonGuideCount = 0;

  readonly currencies: ReadonlyArray<{ key: 'c' | 'h' | 'ac'; icon: string }> = [
    { key: 'c', icon: 'candle' }, { key: 'h', icon: 'heart' }, { key: 'ac', icon: 'ascended-candle' }
  ];

  groups: Array<IProgressGroup> = [];
  requiredDone = false;

  visibleRealms: ReadonlyArray<IRealm> = [];

  private readonly _subscriptions = new SubscriptionBag();

  constructor(
    private readonly _dataService: DataService,
    private readonly _eventService: EventService,
    private readonly _titleService: TitleService,
    private readonly _route: ActivatedRoute,
    private readonly _changeDetectorRef: ChangeDetectorRef
  ) {
    this.visibleRealms = this._dataService.realmConfig.items.filter(r => !r.hidden);
    _route.queryParamMap.subscribe(p => this.onQueryChanged(p));
    _route.paramMap.subscribe(p => this.onParamsChanged(p));
  }

  ngOnInit(): void {
    this._subscriptions.add(this._eventService.itemToggled.subscribe(() => this.calculateCosts()));
  }

  ngOnDestroy(): void {
    this._subscriptions.unsubscribe();
  }

  onQueryChanged(params: ParamMap): void {
    this.highlightTree = params.get('highlightTree') || undefined;
  }

  onParamsChanged(params: ParamMap): void {
    const guid = params.get('guid');
    this.initializeRealm(guid!);
  }

  scrollToAreas(): void {
    this.sectionAreas?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  constellationSpiritClicked(spirit: ISpirit): void {
    this.highlightTree = spirit.tree?.guid;
    if (this.highlightTree && this.divSpiritTrees?.nativeElement) {
      this.divSpiritTrees.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const tree = this.divSpiritTrees.nativeElement.querySelector(
        `app-spirit-tree [data-tree="${spirit.tree?.guid}"]`
      ) as HTMLElement | null;
      tree?.closest('.atmos-realm__tree-wrapper')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    this._changeDetectorRef.markForCheck();
  }

  constellationRealmChanged(realm: IRealm): void {
    this.initializeRealm(realm.guid);
    document.title = `${realm.name} - Sky Planner`;
    window.history.replaceState(window.history.state, '', `/realm/${realm.guid}`);
  }

  private initializeRealm(guid: string): void {
    this.realm = this._dataService.guidMap.get(guid!) as IRealm;
    this._titleService.setTitle(this.realm.name);

    this.spirits = [];
    this.spiritCount = 0;
    this.seasonSpiritCount = 0;
    this.seasonGuideCount = 0;

    this.realm?.areas?.forEach(area => {
      area.spirits?.forEach(spirit => {
        if (spirit.type === 'Regular' || spirit.type === 'Elder') {
          this.spirits.push({ spirit, tree: spirit.treeRevisions?.at(-1) || spirit.tree! });
          this.spiritCount++;
        } else if (spirit.type === 'Season') {
          this.seasonSpiritCount++;
        } else if (spirit.type === 'Guide') {
          this.seasonGuideCount++;
        }
      });
    });

    if (this.realm.elder) {
      this.spirits.push({ spirit: this.realm.elder, tree: this.realm.elder.treeRevisions?.at(-1) || this.realm.elder.tree! });
    }

    this.calculateCosts();
    this._changeDetectorRef.markForCheck();
  }

  private calculateCosts(): void {
    const required = this.createGroup('Required');
    const extra = this.createGroup('Extra');

    this.spirits.forEach(data => {
      if (data.spirit.type === 'Elder') { return; }
      const extraGuids = this.getExtraNodeGuids(data.tree);
      for (const node of TreeHelper.getNodes(data.tree)) {
        const group = extraGuids.has(node.guid) ? extra : required;
        CostHelper.add(group.cost, node);
        CostHelper.add(node.unlocked || node.item?.unlocked ? group.spent : group.remaining, node);
      }
    });

    for (const group of [required, extra]) {
      group.pct = CostHelper.percentage(group.spent, group.cost);
    }

    const hasExtra = this.currencies.some(c => extra.cost[c.key]);
    this.groups = hasExtra ? [required, extra] : [required];
    this.requiredDone = !required.remaining.c && !required.remaining.h && !required.remaining.ac;

    this._changeDetectorRef.markForCheck();
  }

  private createGroup(title: string): IProgressGroup {
    return { title, cost: {}, spent: {}, remaining: {}, pct: {} };
  }

  /** Nodes from the tier holding the second wing buff onwards; these are not needed to meet the elder. */
  private getExtraNodeGuids(tree: ISpiritTree): Set<string> {
    const extra = new Set<string>();
    if (tree.node) {
      NodeHelper.allTier(tree.node).filter(n => (n.tier ?? 0) >= 2).forEach(n => extra.add(n.guid));
      return extra;
    }

    let wingBuffs = 0;
    let reached = false;
    for (const tier of TreeHelper.getTiers(tree)) {
      const nodes = tier.rows.flat().filter((n): n is INode => !!n);
      wingBuffs += nodes.filter(n => n.item?.type === ItemType.WingBuff).length;
      reached ||= wingBuffs >= 2;
      if (reached) { nodes.forEach(n => extra.add(n.guid)); }
    }
    return extra;
  }
}
