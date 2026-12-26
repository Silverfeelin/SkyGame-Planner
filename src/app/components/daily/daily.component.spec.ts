import '@app/extensions/array';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { DateTime } from 'luxon';
import { EMPTY } from 'rxjs';
import { DateHelper } from '@app/helpers/date-helper';
import { CurrencyService } from '@app/services/currency.service';
import { DailyCheckinService } from '@app/services/daily-checkin.service';
import { DataService } from '@app/services/data.service';
import { EventCheckinService } from '@app/services/event-checkin.service';
import { EventService } from '@app/services/event.service';
import { StorageService } from '@app/services/storage.service';
import { DailyComponent } from './daily.component';

describe('Daily tracker at Sky reset', () => {
  it('refreshes the realm, events and check-in reward when the season ends', fakeAsync(() => {
    const reset = DateTime.fromISO('2026-10-01', { zone: DateHelper.skyTimeZone });
    const clock = spyOn(Date, 'now').and.returnValue(reset.toMillis() - 1000);
    const yesterday = { date: reset.minus({ days: 1 }), endDate: reset.minus({ milliseconds: 1 }) };
    const today = { date: reset, endDate: reset.endOf('day') };
    const toggle = jasmine.createSpy().and.returnValue(true);
    TestBed.configureTestingModule({
      providers: [
        { provide: DataService, useValue: {
          guidMap: { get: (guid: string) => ({ guid }) },
          seasonConfig: { items: [{ ...yesterday, guid: 'season' }] },
          eventConfig: { items: [
            { instances: [{ ...yesterday, event: { guid: 'old' } }] },
            { instances: [{ ...today, event: { guid: 'new' } }] }
          ] }
        } },
        { provide: StorageService, useValue: { getKey: () => undefined } },
        { provide: EventService, useValue: { storageChanged: EMPTY } },
        { provide: DailyCheckinService, useValue: { isCheckedIn: () => false, toggle } },
        { provide: CurrencyService, useValue: {} }
      ]
    });
    spyOn(TestBed.inject(EventCheckinService), 'isCheckedIn').and.returnValue(false);

    const tracker = TestBed.runInInjectionContext(() => new DailyComponent());
    tracker.ngOnInit();
    try {
      const realm = tracker.dailyRealm?.guid;
      expect(tracker.activeSeason?.guid).toBe('season');
      expect([...tracker.eventCheckedIn().keys()]).toEqual(['old']);

      clock.and.returnValue(reset.toMillis());
      tick(1000);
      expect(tracker.state().dailyDate).toBe('2026-10-01');
      expect(tracker.dailyRealm?.guid).not.toBe(realm);
      expect(tracker.activeSeason).toBeUndefined();
      expect([...tracker.eventCheckedIn().keys()]).toEqual(['new']);
      const click = new MouseEvent('click');
      tracker.onCheckin(click);
      expect(toggle).toHaveBeenCalledWith(click, undefined);
    } finally {
      tracker.ngOnDestroy();
    }
  }));
});
