import { getDb } from '../connection';
import { SignalLogRow } from '../models/signal';

export class SignalDAO {
  getSignals(code: string, period: string, limit: number = 50): SignalLogRow[] {
    return getDb().prepare(
      'SELECT * FROM signal_logs WHERE code = ? AND period = ? ORDER BY kline_date DESC LIMIT ?'
    ).all(code, period, limit) as unknown as SignalLogRow[];
  }

  getRecentSignals(limit: number = 20): SignalLogRow[] {
    return getDb().prepare(
      'SELECT * FROM signal_logs ORDER BY kline_date DESC LIMIT ?'
    ).all(limit) as unknown as SignalLogRow[];
  }

  insertSignal(signal: {
    code: string;
    period: string;
    signalType: string;
    signalName: string;
    direction: string;
    strength: number;
    detail: string;
    klineDate: string;
  }): void {
    getDb().prepare(`
      INSERT INTO signal_logs (code, period, signal_type, signal_name, direction, strength, detail, kline_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(code, period, signal_type, kline_date) DO UPDATE SET
        signal_name=excluded.signal_name, direction=excluded.direction,
        strength=excluded.strength, detail=excluded.detail
    `).run(signal.code, signal.period, signal.signalType, signal.signalName,
      signal.direction, signal.strength, signal.detail, signal.klineDate);
  }
}

export const signalDAO = new SignalDAO();
