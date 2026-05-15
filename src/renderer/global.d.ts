interface StockApi {
  getStockList: () => Promise<any[]>;
  addStock: (code: string, market: string, name?: string) => Promise<any>;
  removeStock: (code: string) => Promise<any>;
  searchStock: (keyword: string) => Promise<any[]>;
  updateGroup: (code: string, groupName: string) => Promise<any>;
  getQuote: (code: string) => Promise<any>;
  getQuotes: (codes: string[]) => Promise<any[]>;
  getKline: (params: { code: string; period: string; start?: string; end?: string; limit?: number }) => Promise<any[]>;
  getCapitalFlow: (code: string) => Promise<any>;
  getAlertRules: () => Promise<any[]>;
  createAlertRule: (rule: any) => Promise<any>;
  updateAlertRule: (id: number, updates: any) => Promise<any>;
  deleteAlertRule: (id: number) => Promise<any>;
  getAlertLogs: (params: any) => Promise<any[]>;
  markAlertRead: (id: number) => Promise<any>;
  calculateIndicator: (params: any) => Promise<any>;
  calculateAllIndicators: (params: { closes: number[]; highs: number[]; lows: number[]; volumes: number[] }) => Promise<any>;
  getSignalLogs: (params: any) => Promise<any[]>;
  getFullAnalysis: (params: { code: string; period: string; klineData: any[] }) => Promise<any>;
  getConfig: (key: string) => Promise<any>;
  setConfig: (key: string, value: any) => Promise<any>;
  onQuoteUpdate: (cb: (data: any) => void) => () => void;
  onAlertTriggered: (cb: (data: any) => void) => () => void;
  onPlaySound: (cb: (sound: string) => void) => () => void;
  getVersion: () => Promise<string>;
  minimizeToTray: () => Promise<void>;
}

interface Window {
  stockApi: StockApi;
}
