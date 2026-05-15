import { IMarketDataAdapter, QuoteSnapshot, KlineData, IRealtimeConnection } from '../adapters/adapter.interface';
import { SinaAdapter } from '../adapters/sina.adapter';
import { klineDAO } from '../db/dao/kline.dao';
import { eventBus } from '../utils/event-bus';
import { logger } from '../utils/logger';
import { alertEngine } from './alert-engine.service';

export class MarketDataService {
  private adapter: IMarketDataAdapter;
  private connection: IRealtimeConnection | null = null;
  private subscribedCodes: string[] = [];
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.adapter = new SinaAdapter();
  }

  async startMonitoring(codes: string[]): Promise<void> {
    this.subscribedCodes = [...new Set(codes)];
    if (this.subscribedCodes.length === 0) return;

    logger.info('Starting market monitoring', { count: this.subscribedCodes.length });

    try {
      this.connection = this.adapter.createRealtimeConnection(
        this.subscribedCodes,
        (quote: QuoteSnapshot) => this.handleQuote(quote)
      );
    } catch (e) {
      logger.warn('Connection failed, falling back to polling', { error: String(e) });
      this.startPolling();
    }
  }

  stopMonitoring(): void {
    if (this.connection) {
      this.connection.close();
      this.connection = null;
    }
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  addStock(code: string): void {
    if (!this.subscribedCodes.includes(code)) {
      this.subscribedCodes.push(code);
      if (this.connection) {
        this.connection.subscribe([code]);
      }
    }
  }

  removeStock(code: string): void {
    this.subscribedCodes = this.subscribedCodes.filter(function(c) { return c !== code; });
    if (this.connection) {
      this.connection.unsubscribe([code]);
    }
  }

  async getQuote(code: string): Promise<QuoteSnapshot | null> {
    const quotes = await this.adapter.fetchQuoteSnapshot([code]);
    return quotes[0] || null;
  }

  async getQuotes(codes: string[]): Promise<QuoteSnapshot[]> {
    return this.adapter.fetchQuoteSnapshot(codes);
  }

  async getKline(params: {
    code: string;
    period: string;
    start?: string;
    end?: string;
    limit?: number;
  }): Promise<KlineData[]> {
    const cached = klineDAO.getKlines(params.code, params.period, params.limit || 200);
    if (cached.length >= (params.limit || 200)) {
      return cached.map(function(r) {
        return {
          code: r.code,
          period: r.period,
          date: r.trade_date,
          time: r.trade_time || undefined,
          open: r.open,
          high: r.high,
          low: r.low,
          close: r.close,
          volume: r.volume,
          amount: r.amount,
          turnover: r.turnover || undefined,
        };
      }).reverse();
    }

    const fetched = await this.adapter.fetchKline(params);
    klineDAO.batchUpsert(fetched.map(function(k) {
      return {
        code: k.code,
        period: k.period,
        trade_date: k.date,
        trade_time: k.time || null,
        open: k.open,
        high: k.high,
        low: k.low,
        close: k.close,
        volume: k.volume,
        amount: k.amount,
        turnover: k.turnover || null,
      };
    }));
    return fetched;
  }

  async searchStocks(keyword: string): Promise<Array<{ code: string; name: string; market: string }>> {
    return this.adapter.searchStocks(keyword);
  }

  private handleQuote(quote: QuoteSnapshot): void {
    eventBus.emit('quote:updated', quote);
    alertEngine.processQuote({
      code: quote.code,
      name: quote.name,
      price: quote.price,
      changePct: quote.changePct,
      volume: quote.volume,
    });
  }

  private startPolling(): void {
    this.pollTimer = setInterval(async () => {
      try {
        const quotes = await this.adapter.fetchQuoteSnapshot(this.subscribedCodes);
        for (const quote of quotes) {
          this.handleQuote(quote);
        }
      } catch (e) {
        logger.error('Poll error', { error: String(e) });
      }
    }, 3000);
  }
}

export const marketDataService = new MarketDataService();
