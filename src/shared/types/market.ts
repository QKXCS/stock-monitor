export interface QuoteSnapshot {
  code: string;
  name: string;
  price: number;
  open: number;
  high: number;
  low: number;
  preClose: number;
  change: number;
  changePct: number;
  volume: number;
  amount: number;
  turnover: number;
  volumeRatio: number;
  amplitude: number;
  bid1Price: number;
  bid1Volume: number;
  ask1Price: number;
  ask1Volume: number;
  totalMarketCap: number;
  circulatingCap: number;
  peRatio: number;
  pbRatio: number;
  tradeStatus: 'TRADING' | 'PAUSED' | 'CLOSED' | 'UNKNOWN';
  timestamp: number;
  updatedAt: string;
}

export interface KlineData {
  code: string;
  period: string;
  date: string;
  time?: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  amount: number;
  turnover?: number;
}

export interface CapitalFlowData {
  code: string;
  date: string;
  mainNetInflow: number;
  superLargeNet: number;
  largeNet: number;
  mediumNet: number;
  smallNet: number;
  northNetInflow?: number;
  inflowRatio?: number;
}

export type KlinePeriod = '1m' | '5m' | '15m' | '30m' | '60m' | 'day' | 'week' | 'month';
