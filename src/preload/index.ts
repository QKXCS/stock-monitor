import { contextBridge, ipcRenderer } from 'electron';

const api = {
  getStockList: () => ipcRenderer.invoke('stock:list'),
  addStock: (code: string, market: string) => ipcRenderer.invoke('stock:add', { code, market }),
  removeStock: (code: string) => ipcRenderer.invoke('stock:remove', { code }),
  searchStock: (keyword: string) => ipcRenderer.invoke('stock:search', { keyword }),
  updateGroup: (code: string, groupName: string) => ipcRenderer.invoke('stock:updateGroup', { code, groupName }),

  getQuote: (code: string) => ipcRenderer.invoke('market:getQuote', { code }),
  getQuotes: (codes: string[]) => ipcRenderer.invoke('market:getQuotes', { codes }),
  getKline: (params: {
    code: string; period: string; start?: string; end?: string; limit?: number;
  }) => ipcRenderer.invoke('market:getKline', params),
  getCapitalFlow: (code: string) => ipcRenderer.invoke('market:getCapitalFlow', { code }),

  getAlertRules: () => ipcRenderer.invoke('alert:ruleList'),
  createAlertRule: (rule: any) => ipcRenderer.invoke('alert:ruleCreate', rule),
  updateAlertRule: (id: number, updates: any) => ipcRenderer.invoke('alert:ruleUpdate', { id, updates }),
  deleteAlertRule: (id: number) => ipcRenderer.invoke('alert:ruleDelete', { id }),
  getAlertLogs: (params: any) => ipcRenderer.invoke('alert:logList', params),
  markAlertRead: (id: number) => ipcRenderer.invoke('alert:markRead', { id }),

  calculateIndicator: (params: any) => ipcRenderer.invoke('indicator:calculate', params),
  calculateAllIndicators: (params: {
    closes: number[]; highs: number[]; lows: number[]; volumes: number[];
  }) => ipcRenderer.invoke('indicator:calculateAll', params),
  getSignalLogs: (params: any) => ipcRenderer.invoke('indicator:signals', params),
  getFullAnalysis: (params: {
    code: string; period: string; klineData: any[];
  }) => ipcRenderer.invoke('analysis:full', params),

  getConfig: (key: string) => ipcRenderer.invoke('config:get', { key }),
  setConfig: (key: string, value: any) => ipcRenderer.invoke('config:set', { key, value }),

  onQuoteUpdate: (cb: (data: any) => void) => {
    const handler = (_event: any, data: any) => cb(data);
    ipcRenderer.on('push:quoteUpdated', handler);
    return () => ipcRenderer.removeListener('push:quoteUpdated', handler);
  },
  onAlertTriggered: (cb: (data: any) => void) => {
    const handler = (_event: any, data: any) => cb(data);
    ipcRenderer.on('push:alertTriggered', handler);
    return () => ipcRenderer.removeListener('push:alertTriggered', handler);
  },
  onPlaySound: (cb: (sound: string) => void) => {
    const handler = (_event: any, sound: string) => cb(sound);
    ipcRenderer.on('push:playSound', handler);
    return () => ipcRenderer.removeListener('push:playSound', handler);
  },

  getVersion: () => ipcRenderer.invoke('app:getVersion'),
  minimizeToTray: () => ipcRenderer.invoke('app:minimizeToTray'),
};

contextBridge.exposeInMainWorld('stockApi', api);
type StockApi = typeof api;
export type { StockApi };
