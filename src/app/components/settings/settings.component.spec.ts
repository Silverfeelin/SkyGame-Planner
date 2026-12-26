import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { IExport } from '@app/helpers/export-helper';
import { BroadcastService } from '@app/services/broadcast.service';
import { DataService } from '@app/services/data.service';
import { SettingService } from '@app/services/setting.service';
import { StorageService } from '@app/services/storage.service';
import { LocalStorageProvider } from '@app/services/storage/local-storage-provider';
import { StorageProviderFactory } from '@app/services/storage/storage-provider-factory';
import { SettingsComponent } from './settings.component';

describe('Settings data import', () => {
  let settings: SettingsComponent;
  let storage: StorageService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        SettingsComponent,
        { provide: ChangeDetectorRef, useValue: { markForCheck: () => {} } },
        { provide: DataService, useValue: { refreshUnlocked: () => {} } },
        { provide: SettingService, useValue: {} },
        { provide: BroadcastService, useValue: {} },
        { provide: StorageProviderFactory, useValue: { get: () => new LocalStorageProvider() } }
      ]
    });
    spyOn(window, 'confirm').and.returnValue(true);
    spyOn(window, 'alert');
    spyOn(Storage.prototype, 'setItem');
    settings = TestBed.inject(SettingsComponent);
    storage = TestBed.inject(StorageService);
    storage.provider.import({ ...storage.export(), unlocked: 'owned' });
  });

  it('rejects editor JSON and incomplete exports before offering to overwrite progress', () => {
    for (const file of [{ guid: 'item', name: 'Cape' }, [], { storageData: {} }]) {
      settings.handleImportJson(file as unknown as IExport);
      expect(storage.getUnlocked().has('owned')).toBeTrue();
    }
    expect(window.confirm).not.toHaveBeenCalled();
    expect(Storage.prototype.setItem).not.toHaveBeenCalled();
    expect(window.alert).toHaveBeenCalled();
  });

  it('accepts a current export even when it has no unlocks', () => {
    settings.handleImportJson({
      version: '1.1.0', storageData: { ...storage.export(), unlocked: '' }, closetData: { hidden: [] }
    });
    expect(window.confirm).toHaveBeenCalled();
    expect(storage.getUnlocked().size).toBe(0);
  });

  it('still imports legacy progress with top-level unlocks', () => {
    settings.handleImportJson({ unlocked: 'one,two' } as unknown as IExport);
    expect(window.confirm).toHaveBeenCalled();
    expect([...storage.getUnlocked()]).toEqual(['one', 'two']);
  });
});
