import { eastmoneyAdapter } from '../adapters/eastmoney.adapter';
import { getDb } from '../db/connection';
import { logger } from '../utils/logger';

interface CapitalFlowRow {
  id: number;
  code: string;
  trade_date: string;
  main_net_inflow: number;
  super_large_net: number;
  large_net: number;
  medium_net: number;
  small_net: number;
  north_net_inflow: number;
  inflow_ratio: number;
}

export class CapitalFlowService {
  async fetchAndSave(code: string): Promise<CapitalFlowRow[]> {
    const flows = await eastmoneyAdapter.fetchCapitalFlow(code, 30);
    const db = getDb();

    for (const f of flows) {
      db.prepare(`
        INSERT OR REPLACE INTO capital_flow
        (code, trade_date, main_net_inflow, super_large_net, large_net, medium_net, small_net)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(code, f.date, f.mainNetInflow, f.superLargeNet, f.largeNet, f.mediumNet, f.smallNet);
    }

    logger.info('Capital flow synced', { code, days: flows.length });
    return this.getHistory(code);
  }

  getHistory(code: string, limit: number = 30): CapitalFlowRow[] {
    return getDb().prepare(
      'SELECT * FROM capital_flow WHERE code = ? ORDER BY trade_date DESC LIMIT ?'
    ).all(code, limit) as unknown as CapitalFlowRow[];
  }

  getSummary(code: string, days: number = 5): {
    totalMainInflow: number;
    totalSuperLarge: number;
    totalLarge: number;
    avgInflowRatio: number;
  } {
    const rows = this.getHistory(code, days);
    return {
      totalMainInflow: rows.reduce(function(s, r) { return s + r.main_net_inflow; }, 0),
      totalSuperLarge: rows.reduce(function(s, r) { return s + r.super_large_net; }, 0),
      totalLarge: rows.reduce(function(s, r) { return s + r.large_net; }, 0),
      avgInflowRatio: rows.length > 0
        ? rows.reduce(function(s, r) { return s + r.inflow_ratio; }, 0) / rows.length
        : 0,
    };
  }

  async getNorthBoundStatus(): Promise<{
    date: string;
    netInflow: number;
    balance: number;
    trend: 'inflow' | 'outflow' | 'flat';
  } | null> {
    const data = await eastmoneyAdapter.fetchNorthBound();
    if (!data) return null;
    return {
      ...data,
      trend: data.netInflow > 1e8 ? 'inflow' : data.netInflow < -1e8 ? 'outflow' : 'flat',
    };
  }
}

export const capitalFlowService = new CapitalFlowService();
