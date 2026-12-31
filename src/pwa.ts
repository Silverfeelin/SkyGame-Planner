import { signal } from '@angular/core';

interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}

const pendingPrompt = signal<InstallPrompt | undefined>(undefined);
export const installPrompt = pendingPrompt.asReadonly();

export function listenForInstallPrompt(target: EventTarget): void {
  target.addEventListener('beforeinstallprompt', evt => {
    evt.preventDefault();
    pendingPrompt.set(evt as InstallPrompt);
  });
  target.addEventListener('appinstalled', () => pendingPrompt.set(undefined));
}

export async function promptPwa(): Promise<void> {
  const evt = pendingPrompt();
  if (!evt) { return; }
  // Each event can only be used once, even if the user dismisses the dialog.
  pendingPrompt.set(undefined);
  await evt.prompt();
}
