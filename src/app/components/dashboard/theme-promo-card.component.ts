import { ChangeDetectionStrategy, Component, OnDestroy, signal } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { DateTime } from 'luxon';
import { getCurrentTheme, ITheme, loadTheme, previewTheme, setTheme, themes } from 'src/themes';
import { clearColourOverrides, loadThemeOverrides, previewWithoutColourOverrides } from 'src/theme-overrides';

const promo = {
  theme: 'feast',
  background: '/assets/game/background/feast2026.webp',
  endDate: DateTime.local(2027, 1, 8)
};

const DISMISSED_KEY = 'theme-promo.dismissed';

@Component({
  selector: 'app-dashboard-theme-promo',
  templateUrl: './theme-promo-card.component.html',
  styleUrl: './theme-promo-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon]
})
export class DashboardThemePromoComponent implements OnDestroy {
  readonly theme: ITheme = themes.find(t => t.value === promo.theme)!;
  readonly thumbnail = `url(${promo.background})`;

  readonly isVisible = signal(
    localStorage.getItem(DISMISSED_KEY) !== promo.theme
    && getCurrentTheme().value !== promo.theme
    && DateTime.now() < promo.endDate
  );
  readonly previewing = signal(false);

  ngOnDestroy(): void {
    if (this.previewing()) { this.revert(); }
  }

  preview(): void {
    previewTheme(this.theme);
    previewWithoutColourOverrides();
    this.previewing.set(true);
  }

  keep(): void {
    setTheme(this.theme);
    clearColourOverrides();
    this.previewing.set(false);
    this.isVisible.set(false);
  }

  undo(): void {
    this.revert();
    this.previewing.set(false);
  }

  dismiss(): void {
    localStorage.setItem(DISMISSED_KEY, promo.theme);
    this.isVisible.set(false);
  }

  private revert(): void {
    loadTheme();
    loadThemeOverrides();
  }
}
