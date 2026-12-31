import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { EMPTY, Subject } from 'rxjs';
import { IItem, INode, ItemType } from 'skygame-data';
import { DebugService } from '@app/services/debug.service';
import { EventService } from '@app/services/event.service';
import { SpiritTreeRenderService } from '@app/services/spirit-tree-render.service';
import { StorageService } from '@app/services/storage.service';
import { SpiritTreeComponent } from './spirit-tree.component';

describe('Spirit tree purchases', () => {
  const setup = (node: INode) => {
    const wallet = { candles: 20, hearts: 5 };
    TestBed.configureTestingModule({
      providers: [
        { provide: StorageService, useValue: {
          getKey: () => undefined,
          getCurrencies: () => ({ ...wallet }),
          setCurrencies: (value: typeof wallet) => Object.assign(wallet, value),
          addUnlocked: () => {}, removeUnlocked: () => {}
        } },
        { provide: EventService, useValue: { itemToggled: new Subject<IItem>(), clicked: EMPTY, keydown: EMPTY } },
        { provide: DebugService, useValue: {} },
        { provide: SpiritTreeRenderService, useValue: {} },
        { provide: Router, useValue: {} }
      ]
    });
    const fixture = TestBed.createComponent(SpiritTreeComponent);
    fixture.componentRef.setInput('tree', { node });
    const component = fixture.componentInstance;
    return { wallet, component, click: (n: INode) => component.onNodeClicked(new MouseEvent('click'), n) };
  };

  function heart(): INode {
    const item = { guid: 'item', name: 'Heart', type: ItemType.Special } as IItem;
    const node = { guid: 'node', c: 3, item };
    item.nodes = [node];
    return node;
  }

  it('credits a purchased heart and reverses both currencies on undo', () => {
    const node = heart();
    const { wallet, click } = setup(node);
    click(node);
    expect(wallet).toEqual({ candles: 17, hearts: 6 });
    click(node);
    expect(wallet).toEqual({ candles: 20, hearts: 5 });
  });

  it('counts a heart once when unlocking a path, including the cost of the next node', () => {
    const node = heart();
    const next: INode = { guid: 'next', h: 2, prev: node, item: { guid: 'cape', type: ItemType.Cape } as IItem };
    node.n = next;
    next.item!.nodes = [next];
    const { wallet, click } = setup(node);
    click(next);
    expect(wallet).toEqual({ candles: 17, hearts: 4 });
    click(node);
    expect(wallet).toEqual({ candles: 20, hearts: 5 });
  });

  it('handles a whole tree without treating season hearts as regular hearts', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    const node = heart();
    node.n = { guid: 'season', item: { guid: 'other', name: 'Season Heart', type: ItemType.Special } as IItem };
    node.n.n = { guid: 'gift', c: 3, item: { guid: 'giftItem', name: 'Heart Gift', type: ItemType.Special } as IItem };
    const { wallet, component } = setup(node);
    component.unlockAll();
    expect(wallet).toEqual({ candles: 14, hearts: 6 });
    component.unlockAll();
    expect(wallet).toEqual({ candles: 20, hearts: 5 });
  });

  it('refunds the original exchange when removing a whole tree with a shared heart', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    const paid = heart();
    const free = { guid: 'quest', item: paid.item };
    paid.item!.nodes!.push(free);
    const { wallet, component, click } = setup(free);
    click(paid);
    expect(wallet).toEqual({ candles: 17, hearts: 6 });
    component.unlockAll();
    expect(wallet).toEqual({ candles: 20, hearts: 5 });
  });

  it('keeps the existing refund for a cape listed on two trees', () => {
    const item = { guid: 'item', type: ItemType.Cape } as IItem;
    const first = { guid: 'first', c: 10, item };
    const other = { guid: 'other', c: 10, item };
    item.nodes = [first, other];
    const { wallet, click } = setup(first);
    click(first);
    expect(wallet).toEqual({ candles: 10, hearts: 5 });
    click(other);
    expect(wallet).toEqual({ candles: 20, hearts: 5 });
  });

  it('uses the paid node when undoing a purchase through a free copy of the same heart', () => {
    const node = heart();
    const free = { guid: 'quest', item: node.item };
    node.item!.nodes!.push(free);
    const { wallet, click } = setup(node);
    click(node);
    expect(wallet).toEqual({ candles: 17, hearts: 6 });
    click(free);
    expect(wallet).toEqual({ candles: 20, hearts: 5 });
    click(free);
    expect(wallet).toEqual({ candles: 20, hearts: 5 });
    click(node);
    expect(wallet).toEqual({ candles: 20, hearts: 5 });
  });
});
