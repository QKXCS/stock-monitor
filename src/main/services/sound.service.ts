export class SoundService {
  private enabled: boolean = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  play(severity: string): void {
    if (!this.enabled) return;

    let soundFile = 'alert.mp3';
    if (severity === 'CRITICAL') soundFile = 'surge.mp3';

    const { BrowserWindow } = require('electron');
    const mainWindow = BrowserWindow.getAllWindows()[0];
    if (mainWindow) {
      mainWindow.webContents.send('push:playSound', soundFile);
    }
  }
}

export const soundService = new SoundService();
