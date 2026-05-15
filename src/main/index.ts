import { app, BrowserWindow } from 'electron';
import path from 'path';
import { initDb, getDb, closeDb } from './db/connection';
import { runMigration } from './db/migrations/001_initial';
import { registerAllHandlers } from './ipc/index';
import { createTray, destroyTray } from './tray';
import { schedulerService } from './services/scheduler.service';
import { stockDAO } from './db/dao/stock.dao';
import { marketDataService } from './services/market-data.service';
import { logger } from './utils/logger';

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    title: '股票盯盘',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', '..', 'renderer', 'index.html'));
  }

  mainWindow.once('ready-to-show', function() {
    mainWindow?.show();
    autoStartMonitoring();
  });

  mainWindow.on('close', function(event: Electron.Event) {
    event.preventDefault();
    mainWindow?.hide();
  });

  mainWindow.on('closed', function() {
    mainWindow = null;
  });
}

function autoStartMonitoring(): void {
  const activeStocks = stockDAO.getActive();
  if (activeStocks.length > 0) {
    const codes = activeStocks.map(function(s) { return s.code; });
    marketDataService.startMonitoring(codes);
  }
}

app.whenReady().then(async function() {
  await initDb();
  const db = getDb();
  runMigration(db);

  registerAllHandlers();

  createWindow();
  createTray();

  schedulerService.start();

  logger.info('Application started');
});

app.on('window-all-closed', function() {});

app.on('before-quit', function() {
  schedulerService.stop();
  marketDataService.stopMonitoring();
  destroyTray();
  closeDb();
});

app.on('activate', function() {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  } else {
    mainWindow?.show();
  }
});
