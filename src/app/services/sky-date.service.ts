import { Injectable, NgZone, inject, signal } from '@angular/core';
import { DateTime } from 'luxon';
import { DateHelper } from '@app/helpers/date-helper';

const TICK_MS = 1000;

@Injectable({ providedIn: 'root' })
export class SkyDateService {
  private readonly _today = signal<DateTime>(DateHelper.todaySky(), { equal: (a, b) => a.hasSame(b, 'day') });

  /** The current Sky day as a reactive signal. */
  readonly today = this._today.asReadonly();

  constructor() {
    inject(NgZone).runOutsideAngular(() => {
      window.setInterval(() => this._today.set(DateHelper.todaySky()), TICK_MS);
    });
  }
}
