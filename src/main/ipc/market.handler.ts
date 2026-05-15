import { ipcMain } from 'electron';
import { marketDataService } from '../services/market-data.service';

export function registerMarketHandlers(): void {
  ipcMain.handle('market:getQuote', async (_event, { code }: { code: string }) => {
    return marketDataService.getQuote(code);
  });

  ipcMain.handle('market:getQuotes', async (_event, { codes }: { codes: string[] }) => {
    return marketDataService.getQuotes(codes);
  });

  ipcMain.handle('market:getKline', async (_event, params: {
    code: string;
    period: string;
    start?: string;
    end?: string;
    limit?: number;
  }) => {
    return marketDataService.getKline(params);
  });
}
