import { ipcMain } from 'electron';
import { IndicatorEngine } from '../services/indicator-engine.service';
import { signalDAO } from '../db/dao/signal.dao';

export function registerIndicatorHandlers(): void {
  ipcMain.handle('indicator:calculate', async (_event, params: {
    closes: number[];
    highs?: number[];
    lows?: number[];
    type: string;
    period?: number;
  }) => {
    switch (params.type) {
      case 'MACD':
        return IndicatorEngine.calcMACD(params.closes);
      case 'KDJ':
        return IndicatorEngine.calcKDJ(params.highs || [], params.lows || [], params.closes);
      case 'RSI':
        return IndicatorEngine.calcRSI(params.closes, params.period || 14);
      case 'BOLL':
        return IndicatorEngine.calcBollinger(params.closes, params.period || 20);
      case 'MA':
        return IndicatorEngine.calcMA(params.closes, params.period || 20);
      default:
        return null;
    }
  });

  ipcMain.handle('indicator:calculateAll', async (_event, params: {
    closes: number[];
    highs: number[];
    lows: number[];
    volumes: number[];
  }) => {
    return IndicatorEngine.calcAll(params.closes, params.highs, params.lows, params.volumes);
  });

  ipcMain.handle('indicator:signals', async (_event, params: {
    code?: string;
    period?: string;
    limit?: number;
  }) => {
    if (params.code && params.period) {
      return signalDAO.getSignals(params.code, params.period, params.limit || 50);
    }
    return signalDAO.getRecentSignals(params.limit || 20);
  });
}
