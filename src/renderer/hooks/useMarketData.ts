import { useEffect, useRef } from 'react';
import { useMarketStore } from '../stores/market.store';
import { useStockStore } from '../stores/stock.store';

export function useMarketData() {
  const updateQuotes = useMarketStore((s) => s.updateQuotes);
  const setConnectionStatus = useMarketStore((s) => s.setConnectionStatus);
  const stocks = useStockStore((s) => s.stocks);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const fetchQuotes = async () => {
      const activeCodes = stocks.filter((s) => s.is_active).map((s) => s.code);
      if (activeCodes.length === 0) {
        setConnectionStatus('connected');
        return;
      }
      try {
        const quotes = await window.stockApi.getQuotes(activeCodes);
        if (quotes && quotes.length > 0) {
          updateQuotes(quotes);
        }
        setConnectionStatus('connected');
      } catch {
        setConnectionStatus('disconnected');
      }
    };

    fetchQuotes();
    intervalRef.current = setInterval(fetchQuotes, 5000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [stocks, updateQuotes, setConnectionStatus]);
}
