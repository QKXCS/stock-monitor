import React, { useEffect, useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useMarketStore } from '../stores/market.store';
import { useKlineData } from '../hooks/useKlineData';
import { useAnalysis } from '../hooks/useAnalysis';
import PeriodSelector from '../components/charts/PeriodSelector';
import CandlestickChart from '../components/charts/CandlestickChart';
import MACDChart from '../components/charts/MACDChart';
import KDJChart from '../components/charts/KDJChart';
import RSIChart from '../components/charts/RSIChart';
import AnalysisPanel from '../components/analysis/AnalysisPanel';
import type { KlinePeriod } from '../../shared/types/market';

interface Props {
  code: string;
  onBack: () => void;
}

interface CapitalData {
  history: any[];
  summary: { totalMainInflow: number; totalSuperLarge: number; totalLarge: number; avgInflowRatio: number };
  northBound: { date: string; netInflow: number; balance: number; trend: string } | null;
}

export default function StockDetail({ code, onBack }: Props) {
  const quote = useMarketStore((s) => s.quotes[code]);
  const [period, setPeriod] = useState<KlinePeriod>('day');
  const [showBollinger, setShowBollinger] = useState(false);
  const [capital, setCapital] = useState<CapitalData | null>(null);

  const { klineData, dates, indicators, loading: klineLoading, error: klineError, refetch: refetchKline } = useKlineData(code, period);
  const { analysis, loading: analysisLoading } = useAnalysis(code, period, klineData);

  useEffect(() => {
    loadCapital();
  }, [code]);

  const loadCapital = async () => {
    try {
      const data = await window.stockApi.getCapitalFlow(code);
      setCapital(data);
    } catch {
      // capital data may not be available
    }
  };

  const pct = quote ? quote.changePct : 0;
  const colorClass = pct > 0 ? 'price-up' : pct < 0 ? 'price-down' : 'price-flat';
  const fmtYi = (v: number) => (v / 1e8).toFixed(2) + '亿';

  return (
    <div className="h-full flex flex-col p-4 overflow-auto">
      {/* Header */}
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3 shrink-0">
        <ArrowLeft size={16} /> 返回自选列表
      </button>

      <div className="flex items-center gap-4 mb-3 shrink-0">
        <div>
          <div className="text-2xl font-bold">{quote ? quote.name : code}</div>
          <div className="text-sm text-muted-foreground font-mono">{code}</div>
        </div>
        <div className="ml-auto text-right">
          <div className={'text-3xl font-bold font-mono ' + colorClass}>
            {quote ? quote.price.toFixed(2) : '--'}
          </div>
          <div className={'text-lg font-mono ' + colorClass}>
            {quote ? (pct > 0 ? '+' : '') + pct.toFixed(2) + '%' : '--'}
          </div>
        </div>
      </div>

      {/* OHLC grid */}
      <div className="grid grid-cols-4 gap-3 mb-3 shrink-0">
        {[['开盘', quote ? quote.open : null],['最高', quote ? quote.high : null],['最低', quote ? quote.low : null],['昨收', quote ? quote.preClose : null]].map(([label, val]) => (
          <div key={label as string} className="bg-card rounded-lg p-3">
            <div className="text-xs text-muted-foreground">{label}</div>
            <div className="text-sm font-mono mt-1">{val != null ? (val as number).toFixed(2) : '--'}</div>
          </div>
        ))}
      </div>

      {/* Period selector + Bollinger toggle */}
      <div className="flex items-center justify-between mb-3 shrink-0">
        <PeriodSelector value={period} onChange={setPeriod} />
        <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showBollinger}
            onChange={(e) => setShowBollinger(e.target.checked)}
            className="w-3.5 h-3.5"
          />
          布林带
        </label>
      </div>

      {/* Chart area */}
      <div className="flex-1 overflow-auto min-h-0">
        {klineLoading && (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 size={24} className="animate-spin mr-2" />
            <span className="text-sm">加载K线数据...</span>
          </div>
        )}

        {klineError && (
          <div className="bg-card rounded-lg p-6 text-center">
            <p className="text-sm text-danger mb-3">{klineError}</p>
            <button
              onClick={refetchKline}
              className="px-4 py-1.5 rounded bg-primary text-primary-foreground text-sm hover:opacity-90"
            >
              重新加载
            </button>
          </div>
        )}

        {!klineLoading && !klineError && indicators && (
          <>
            <CandlestickChart
              klineData={klineData}
              dates={dates}
              ma5={indicators.ma5}
              ma10={indicators.ma10}
              ma20={indicators.ma20}
              ma60={indicators.ma60}
              bollinger={indicators.bollinger}
              showBollinger={showBollinger}
            />
            <MACDChart
              dif={indicators.macd.dif}
              dea={indicators.macd.dea}
              macdBar={indicators.macd.macdBar}
              dates={dates}
            />
            <KDJChart
              k={indicators.kdj.k}
              d={indicators.kdj.d}
              j={indicators.kdj.j}
              dates={dates}
            />
            <RSIChart
              rsi={indicators.rsi.values}
              dates={dates}
            />
          </>
        )}

        {/* Analysis panel */}
        {analysisLoading && (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <Loader2 size={18} className="animate-spin mr-2" />
            <span className="text-sm">智能分析中...</span>
          </div>
        )}
        {!analysisLoading && analysis && <AnalysisPanel analysis={analysis} />}

        {/* Capital flow section */}
        {capital && (
          <div className="mt-4 shrink-0">
            <h3 className="text-sm font-medium text-muted-foreground mb-2">资金流向</h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-card rounded-lg p-3">
                <div className="text-xs text-muted-foreground">主力净流入 (5日)</div>
                <div className={'text-sm font-mono mt-1 ' + (capital.summary.totalMainInflow >= 0 ? 'price-up' : 'price-down')}>
                  {fmtYi(capital.summary.totalMainInflow)}
                </div>
              </div>
              <div className="bg-card rounded-lg p-3">
                <div className="text-xs text-muted-foreground">超大单净流入</div>
                <div className={'text-sm font-mono mt-1 ' + (capital.summary.totalSuperLarge >= 0 ? 'price-up' : 'price-down')}>
                  {fmtYi(capital.summary.totalSuperLarge)}
                </div>
              </div>
              <div className="bg-card rounded-lg p-3">
                <div className="text-xs text-muted-foreground">大单净流入</div>
                <div className={'text-sm font-mono mt-1 ' + (capital.summary.totalLarge >= 0 ? 'price-up' : 'price-down')}>
                  {fmtYi(capital.summary.totalLarge)}
                </div>
              </div>
            </div>
            {capital.northBound && (
              <div className="mt-2 bg-card rounded-lg p-3 flex items-center gap-4">
                <div className="text-xs text-muted-foreground">北向资金 ({capital.northBound.date})</div>
                <div className={'text-sm font-mono ' + (capital.northBound.netInflow >= 0 ? 'price-up' : 'price-down')}>
                  {fmtYi(capital.northBound.netInflow)}
                </div>
                <span className={'text-xs px-1.5 py-0.5 rounded ' +
                  (capital.northBound.trend === 'inflow' ? 'bg-danger/10 text-danger' :
                   capital.northBound.trend === 'outflow' ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground')}>
                  {capital.northBound.trend === 'inflow' ? '流入' : capital.northBound.trend === 'outflow' ? '流出' : '持平'}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="h-8" />
      </div>
    </div>
  );
}
