import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DateTime } from 'luxon';
import { DateHelper } from 'src/app/helpers/date-helper';
import { SkyDateService } from 'src/app/services/sky-date.service';

@Component({
    selector: 'app-days-left',
    templateUrl: './days-left.component.html',

    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true
})
export class DaysLeftComponent {
  private readonly _skyDateService = inject(SkyDateService);

  readonly date = input<DateTime>();
  readonly start = input<DateTime>();
  readonly end = input<DateTime>();

  readonly label = computed(() => {
    this._skyDateService.today(); // React to Sky day changes.
    const date = this.date() ?? DateTime.now();
    const start = this.start();
    const end = this.end();
    if (start && date < start) { return this.getLabelBeforeStart(date, start); }
    if (start && !end) { return 'ongoing'; }
    if (end && date < end) { return this.getLabelBeforeEnd(date, end); }
    return end ? 'ended' : '';
  });

  private getLabelBeforeStart(date: DateTime, start: DateTime): string {
    const days = DateHelper.daysBetween(date, start);
    if (days === 1) { return 'tomorrow'; }
    return `in ${days} days`;
  }

  private getLabelBeforeEnd(date: DateTime, end: DateTime): string {
    const days = DateHelper.daysBetween(date, end);
    if (days === 1) { return 'last day'; }
    return `${days} days left`;
  }
}
