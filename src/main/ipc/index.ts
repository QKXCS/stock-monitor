import { ipcMain, app } from 'electron';
import { registerStockHandlers } from './stock.handler';
import { registerMarketHandlers } from './market.handler';
import { registerAlertHandlers } from './alert.handler';
import { registerIndicatorHandlers } from './indicator.handler';
import { registerConfigHandlers } from './config.handler';
import { registerCapitalHandlers } from './capital.handler';
import { registerAnalysisHandlers } from './analysis.handler';

export function registerAllHandlers(): void {
  registerStockHandlers();
  registerMarketHandlers();
  registerAlertHandlers();
  registerIndicatorHandlers();
  registerAnalysisHandlers();
  registerConfigHandlers();
  registerCapitalHandlers();

  ipcMain.handle('app:getVersion', () => app.getVersion());
  ipcMain.handle('app:minimizeToTray', () => {
    const { BrowserWindow } = require('electron');
    const win = BrowserWindow.getAllWindows()[0];
    if (win) win.hide();
  });
}
