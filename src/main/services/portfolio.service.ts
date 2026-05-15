import { stockDAO } from '../db/dao/stock.dao';
import { StockRow } from '../db/models/stock';
import { marketDataService } from './market-data.service';

export class PortfolioService {
  getAll(): StockRow[] {
    return stockDAO.getAll();
  }

  getActive(): StockRow[] {
    return stockDAO.getActive();
  }

  async add(code: string, market: string): Promise<StockRow> {
    const existing = stockDAO.getByCode(code);
    if (existing) return existing;

    const results = await marketDataService.searchStocks(code);
    let name = code;
    if (results.length > 0) {
      name = results[0].name;
    }

    const stock = stockDAO.insert(code, market, name);
    marketDataService.addStock(code);
    return stock;
  }

  remove(code: string): void {
    stockDAO.remove(code);
    marketDataService.removeStock(code);
  }

  updateGroup(code: string, groupName: string): void {
    stockDAO.updateGroup(code, groupName);
  }

  updateActive(code: string, isActive: boolean): void {
    stockDAO.updateActive(code, isActive);
    if (isActive) {
      marketDataService.addStock(code);
    } else {
      marketDataService.removeStock(code);
    }
  }
}

export const portfolioService = new PortfolioService();
