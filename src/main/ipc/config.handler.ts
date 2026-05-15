import { ipcMain } from 'electron';
import Store from 'electron-store';

const store = new Store({
  defaults: {
    app: { autoStart: false, minimizeToTray: true, theme: 'dark' },
    alert: { soundEnabled: true, notificationEnabled: true, alertSoundFile: 'alert.mp3' },
    display: { refreshInterval: 1000, columns: ['code', 'name', 'price', 'change_pct', 'volume'] },
  },
});

export function registerConfigHandlers(): void {
  ipcMain.handle('config:get', async (_event, { key }: { key: string }) => {
    return store.get(key);
  });

  ipcMain.handle('config:set', async (_event, { key, value }: { key: string; value: unknown }) => {
    store.set(key, value);
    return { success: true };
  });
}
