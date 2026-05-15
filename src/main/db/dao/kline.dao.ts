import { getDb } from '../connection';
import { KlineRow } from '../models/kline';

export class KlineDAO {
  getKlines(code: string, period: string, limit: number = 200): KlineRow[] {
    return getDb().prepare(
      'SELECT * FROM kline_cache WHERE code = ? AND period = ? ORDER BY trade_date DESC, trade_time DESC LIMIT ?'
    ).all(code, period, limit) as unknown as KlineRow[];
  }

  getKlinesRange(code: string, period: string, start: string, end: string): KlineRow[] {
    return getDb().prepare(
      'SELECT * FROM kline_cache WHERE code = ? AND period = ? AND trade_date >= ? AND trade_date <= ? ORDER BY trade_date ASC, trade_time ASC'
    ).all(code, period, start, end) as unknown as KlineRow[];
  }

  getRecentVolumes(code: string, period: string, days: number): Array<{ volume: number }> {
    return getDb().prepare(
      'SELECT volume FROM kline_cache WHERE code = ? AND period = ? ORDER BY trade_date DESC LIMIT ?'
    ).all(code, period, days) as unknown as Array<{ volume: number }>;
  }

  upsert(row: Omit<KlineRow, 'id' | 'created_at'>): void {
    getDb().prepare(`
      INSERT INTO kline_cache (code, period, trade_date, trade_time, open, high, low, close, volume, amount, turnover)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(code, period, trade_date, trade_time) DO UPDATE SET
        open=excluded.open, high=excluded.high, low=excluded.low, close=excluded.close,
        volume=excluded.volume, amount=excluded.amount, turnover=excluded.turnover
    `).run(row.code, row.period, row.trade_date, row.trade_time,
      row.open, row.high, row.low, row.close, row.volume, row.amount, row.turnover);
  }

  batchUpsert(rows: Omit<KlineRow, 'id' | 'created_at'>[]): void {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO kline_cache (code, period, trade_date, trade_time, open, high, low, close, volume, amount, turnover)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(code, period, trade_date, trade_time) DO UPDATE SET
        open=excluded.open, high=excluded.high, low=excluded.low, close=excluded.close,
        volume=excluded.volume, amount=excluded.amount, turnover=excluded.turnover
    `);
    db.transaction(function() {
      for (const item of rows) {
        stmt.run(item.code, item.period, item.trade_date, item.trade_time,
          item.open, item.high, item.low, item.close, item.volume, item.amount, item.turnover);
      }
    });
  }
}

export const klineDAO = new KlineDAO();
