import { ipcMain } from 'electron';
import { portfolioService } from '../services/portfolio.service';
import { marketDataService } from '../services/market-data.service';

export function registerStockHandlers(): void {
  ipcMain.handle('stock:list', async () => {
    return portfolioService.getAll();
  });

  ipcMain.handle('stock:add', async (_event, { code, market }: { code: string; market: string }) => {
    if (!code || !market) throw new Error('code and market are required');
    return portfolioService.add(code, market);
  });

  ipcMain.handle('stock:remove', async (_event, { code }: { code: string }) => {
    portfolioService.remove(code);
    return { success: true };
  });

  ipcMain.handle('stock:search', async (_event, { keyword }: { keyword: string }) => {
    return marketDataService.searchStocks(keyword);
  });

  ipcMain.handle('stock:updateGroup', async (_event, { code, groupName }: { code: string; groupName: string }) => {
    portfolioService.updateGroup(code, groupName);
    return { success: true };
  });
}
