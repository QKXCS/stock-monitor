import { klineDAO } from '../db/dao/kline.dao';
import { marketDataService } from './market-data.service';
import { logger } from '../utils/logger';

export class DataSyncService {
  async syncKline(code: string, period: string): Promise<void> {
    try {
      const cached = klineDAO.getKlines(code, period, 1);
      if (cached.length === 0) {
        await marketDataService.getKline({ code, period, limit: 200 });
        logger.info('Synced kline data', { code, period });
      }
    } catch (e) {
      logger.error('Kline sync error', { code, period, error: String(e) });
    }
  }

  async syncAllActive(periods: string[]): Promise<void> {
    const { stockDAO } = require('../db/dao/stock.dao');
    const active = stockDAO.getActive();
    for (const stock of active) {
      for (const period of periods) {
        await this.syncKline(stock.code, period);
      }
    }
  }
}

export const dataSyncService = new DataSyncService();
