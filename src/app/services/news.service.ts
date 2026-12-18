import { Injectable, signal } from '@angular/core';

/** Bump when the What's new page gets a new entry. */
export const NEWS_VERSION = '2026-12';

const SEEN_KEY = 'news.seen';

@Injectable({ providedIn: 'root' })
export class NewsService {
  private readonly seen = signal(localStorage.getItem(SEEN_KEY));

  /** Only visitors who opened the page before are alerted about newer entries. */
  readonly hasUnread = () => this.seen() !== null && this.seen() !== NEWS_VERSION;

  markRead(): void {
    localStorage.setItem(SEEN_KEY, NEWS_VERSION);
    this.seen.set(NEWS_VERSION);
  }
}
