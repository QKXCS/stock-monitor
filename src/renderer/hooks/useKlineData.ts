import { useState, useEffect, useCallback } from 'react';
import type { KlinePeriod } from '../../shared/types/market';
import type { AllIndicatorResults } from '../../shared/types/analysis';

interface KlineDataResult {
  klineData: any[];
  dates: string[];
  indicators: AllIndicatorResults | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useKlineData(code: string, period: KlinePeriod): KlineDataResult {
  const [klineData, setKlineData] = useState<any[]>([]);
  const [dates, setDates] = useState<string[]>([]);
  const [indicators, setIndicators] = useState<AllIndicatorResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await window.stockApi.getKline({ code, period, limit: 200 });
      if (!data || data.length === 0) {
        setKlineData([]);
        setDates([]);
        setIndicators(null);
        setLoading(false);
        return;
      }

      const closes = data.map((d: any) => d.close);
      const highs = data.map((d: any) => d.high);
      const lows = data.map((d: any) => d.low);
      const volumes = data.map((d: any) => d.volume);
      const dts = data.map((d: any) => d.date);

      const ind = await window.stockApi.calculateAllIndicators({ closes, highs, lows, volumes });

      setKlineData(data);
      setDates(dts);
      setIndicators(ind);
    } catch (err: any) {
      setError(err?.message || '加载K线数据失败');
    } finally {
      setLoading(false);
    }
  }, [code, period]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { klineData, dates, indicators, loading, error, refetch: fetchData };
}
