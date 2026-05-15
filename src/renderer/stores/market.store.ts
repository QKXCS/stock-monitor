import { create } from 'zustand';

interface QuoteData {
  code: string;
  name: string;
  price: number;
  changePct: number;
  volume: number;
  open: number;
  high: number;
  low: number;
  preClose: number;
}

interface MarketStore {
  quotes: Record<string, QuoteData>;
  connectionStatus: 'connected' | 'disconnected';
  setConnectionStatus: (s: 'connected' | 'disconnected') => void;
  updateQuote: (q: QuoteData) => void;
  updateQuotes: (qs: QuoteData[]) => void;
}

export const useMarketStore = create<MarketStore>((set) => ({
  quotes: {},
  connectionStatus: 'disconnected',

  setConnectionStatus: (status) => set({ connectionStatus: status }),

  updateQuote: (quote) =>
    set((state) => ({
      quotes: { ...state.quotes, [quote.code]: quote },
    })),

  updateQuotes: (quotes) =>
    set((state) => {
      const newQuotes = { ...state.quotes };
      for (const q of quotes) {
        newQuotes[q.code] = q;
      }
      return { quotes: newQuotes };
    }),
}));
