import type { MACDResult, KDJResult, BollingerResult } from './indicator';

export interface RsiResult {
  values: number[];
  isOverbought: boolean;
  isOversold: boolean;
  latest: number;
}

export interface AllIndicatorResults {
  macd: MACDResult;
  kdj: KDJResult;
  rsi: RsiResult;
  bollinger: BollingerResult;
  ma5: number[];
  ma10: number[];
  ma20: number[];
  ma60: number[];
  volumeMa: number;
}

export interface Recommendation {
  label: '强烈买入' | '买入' | '增持' | '中性' | '减持' | '卖出' | '强烈卖出';
  score: number;
  confidence: number;
  summary: string;
}

export interface KeySignals {
  macd: { signal: string; detail: string };
  kdj: { status: string; detail: string };
  rsi: { status: string; value: number; detail: string };
  volume: { trend: string; detail: string };
  bollinger: { position: string; detail: string };
}

export interface SupportResistanceResult {
  support: number;
  resistance: number;
  supportDistancePct: number;
  resistanceDistancePct: number;
  currentPrice: number;
}

export interface TrendResult {
  direction: 'UP' | 'DOWN' | 'FLAT';
  strength: number;
  detail: string;
}

export interface TrendResults {
  shortTerm: TrendResult;
  mediumTerm: TrendResult;
  longTerm: TrendResult;
}

export interface StockAnalysis {
  recommendation: Recommendation;
  keySignals: KeySignals;
  supportResistance: SupportResistanceResult;
  trends: TrendResults;
  score: number;
  timestamp: number;
}
