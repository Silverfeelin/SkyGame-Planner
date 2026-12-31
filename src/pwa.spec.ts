import { installPrompt, listenForInstallPrompt, promptPwa } from './pwa';

describe('PWA installation', () => {
  const target = new EventTarget();
  beforeAll(() => listenForInstallPrompt(target));
  afterEach(() => { target.dispatchEvent(new Event('appinstalled')); });

  function offerInstall() {
    const prompt = jasmine.createSpy('prompt').and.resolveTo({ outcome: 'dismissed' });
    const evt = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt });
    target.dispatchEvent(evt);
    expect(evt.defaultPrevented).toBeTrue();
    return prompt;
  }

  it('consumes each prompt once and accepts a new offer after dismissal', async () => {
    const first = offerInstall();
    await Promise.all([promptPwa(), promptPwa()]);
    expect(first).toHaveBeenCalledTimes(1);
    expect(installPrompt()).toBeUndefined();

    const next = offerInstall();
    await promptPwa();
    expect(next).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledTimes(1);
  });

  it('discards a pending offer when the app is installed elsewhere', async () => {
    const prompt = offerInstall();
    target.dispatchEvent(new Event('appinstalled'));
    await promptPwa();
    expect(prompt).not.toHaveBeenCalled();
    expect(installPrompt()).toBeUndefined();
  });
});
