import schedule from 'node-schedule';
import { MarketCalendar } from '../utils/market-calendar';
import { marketDataService } from './market-data.service';
import { logger } from '../utils/logger';
import { stockDAO } from '../db/dao/stock.dao';

export class SchedulerService {
  private jobs: schedule.Job[] = [];

  start(): void {
    const statusJob = schedule.scheduleJob('* * * * *', () => {
      const isOpen = MarketCalendar.isMarketOpen();
      const activeStocks = stockDAO.getActive();

      if (isOpen && activeStocks.length > 0) {
        const codes = activeStocks.map(function(s) { return s.code; });
        marketDataService.startMonitoring(codes);
      } else if (!isOpen) {
        marketDataService.stopMonitoring();
      }
    });
    this.jobs.push(statusJob);

    const cleanupJob = schedule.scheduleJob('0 3 * * *', () => {
      logger.info('Running daily data cleanup');
    });
    this.jobs.push(cleanupJob);

    logger.info('Scheduler started');
  }

  stop(): void {
    this.jobs.forEach(function(j) { j.cancel(); });
    this.jobs = [];
  }
}

export const schedulerService = new SchedulerService();
