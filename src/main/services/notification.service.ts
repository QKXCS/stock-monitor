import { Notification } from 'electron';
import { AlertLogRow } from '../db/models/alert';

export class NotificationService {
  show(alert: AlertLogRow): void {
    if (!Notification.isSupported()) return;

    const notification = new Notification({
      title: alert.title,
      body: alert.message,
    });

    notification.on('click', () => {
      const { BrowserWindow } = require('electron');
      const mainWindow = BrowserWindow.getAllWindows()[0];
      if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
        mainWindow.webContents.send('push:navigateToAlert', alert.id);
      }
    });

    notification.show();
  }

  showSimple(title: string, body: string): void {
    if (!Notification.isSupported()) return;
    new Notification({ title, body }).show();
  }
}

export const notificationService = new NotificationService();
