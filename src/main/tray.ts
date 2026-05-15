import { Tray, Menu, app, BrowserWindow, nativeImage } from 'electron';
import path from 'path';
import fs from 'fs';

let tray: Tray | null = null;

export function createTray(): Tray {
  const iconPath = path.join(app.getAppPath(), 'resources', 'tray.png');

  let icon: Electron.NativeImage;
  if (fs.existsSync(iconPath)) {
    icon = nativeImage.createFromPath(iconPath);
  } else {
    icon = nativeImage.createEmpty();
  }

  tray = new Tray(icon);

  const menu = Menu.buildFromTemplate([
    {
      label: '显示主窗口',
      click: () => {
        const win = BrowserWindow.getAllWindows()[0];
        if (win) { win.show(); win.focus(); }
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => { app.exit(0); },
    },
  ]);

  tray.setToolTip('股票盯盘');
  tray.setContextMenu(menu);

  tray.on('double-click', () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (win) { win.show(); win.focus(); }
  });

  return tray;
}

export function destroyTray(): void {
  if (tray) { tray.destroy(); tray = null; }
}
