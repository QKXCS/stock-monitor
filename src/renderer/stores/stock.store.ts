import { create } from 'zustand';

interface Stock {
  id: number;
  code: string;
  market: string;
  name: string;
  group_name: string;
  sort_order: number;
  is_active: number;
}

interface StockStore {
  stocks: Stock[];
  loading: boolean;
  loadStocks: () => Promise<void>;
  addStock: (code: string, market: string, name?: string) => Promise<void>;
  removeStock: (code: string) => Promise<void>;
}

export const useStockStore = create<StockStore>((set, get) => ({
  stocks: [],
  loading: false,

  loadStocks: async () => {
    set({ loading: true });
    try {
      const stocks = await window.stockApi.getStockList();
      set({ stocks, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  addStock: async (code, market, name) => {
    await window.stockApi.addStock(code, market, name);
    await get().loadStocks();
  },

  removeStock: async (code) => {
    await window.stockApi.removeStock(code);
    await get().loadStocks();
  },
}));
