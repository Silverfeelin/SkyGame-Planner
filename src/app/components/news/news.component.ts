import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NewsService } from '@app/services/news.service';
import { FoldableCardComponent } from '../shared/foldable-card/foldable-card.component';

@Component({
  selector: 'app-news',
  templateUrl: './news.component.html',
  styleUrl: './news.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FoldableCardComponent, RouterLink]
})
export class NewsComponent {
  constructor() {
    inject(NewsService).markRead();
  }
}
