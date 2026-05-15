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
  tradeStatus: string;
  timestamp: number;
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

export interface IMarketDataAdapter {
  fetchQuoteSnapshot(codes: string[]): Promise<QuoteSnapshot[]>;
  fetchKline(params: {
    code: string;
    period: string;
    start?: string;
    end?: string;
    limit?: number;
  }): Promise<KlineData[]>;
  fetchCapitalFlow(code: string, date?: string): Promise<CapitalFlowData[]>;
  searchStocks(keyword: string): Promise<Array<{ code: string; name: string; market: string }>>;
  createRealtimeConnection(codes: string[], onQuote: (quote: QuoteSnapshot) => void): IRealtimeConnection;
}

export interface IRealtimeConnection {
  subscribe(codes: string[]): void;
  unsubscribe(codes: string[]): void;
  close(): void;
}
