import { useState, useEffect } from 'react';
import type { StockAnalysis } from '../../shared/types/analysis';
import type { KlinePeriod } from '../../shared/types/market';

interface AnalysisResult {
  analysis: StockAnalysis | null;
  loading: boolean;
  error: string | null;
}

export function useAnalysis(code: string, period: KlinePeriod, klineData: any[]): AnalysisResult {
  const [analysis, setAnalysis] = useState<StockAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!klineData || klineData.length === 0) {
      setAnalysis(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    window.stockApi.getFullAnalysis({ code, period, klineData })
      .then((result: StockAnalysis) => {
        if (!cancelled) setAnalysis(result);
      })
      .catch((err: any) => {
        if (!cancelled) setError(err?.message || '分析数据加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [code, period, klineData]);

  return { analysis, loading, error };
}
