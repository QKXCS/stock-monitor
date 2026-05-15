import type { RsiResult, AllIndicatorResults, SupportResistanceResult } from '../../shared/types/analysis';

export interface MACDResult {
  dif: number[];
  dea: number[];
  macdBar: number[];
  isGoldenCross: boolean;
  isDeathCross: boolean;
}

export interface KDJResult {
  k: number[];
  d: number[];
  j: number[];
  isOverbought: boolean;
  isOversold: boolean;
}

export interface BollingerResult {
  ma: number[];
  upper: number[];
  lower: number[];
  isUpperTouch: boolean;
  isLowerTouch: boolean;
}

export class IndicatorEngine {
  static calcMA(data: number[], period: number): number[] {
    const result: number[] = [];
    for (let i = 0; i < data.length; i++) {
      if (i < period - 1) { result.push(NaN); continue; }
      result.push(data.slice(i - period + 1, i + 1).reduce((s, v) => s + v, 0) / period);
    }
    return result;
  }

  private static EMA(data: number[], period: number): number[] {
    const k = 2 / (period + 1);
    const result: number[] = [];
    for (let i = 0; i < data.length; i++) {
      if (i === 0) result.push(data[0]);
      else result.push(data[i] * k + result[i - 1] * (1 - k));
    }
    return result;
  }

  static calcMACD(
    closes: number[],
    fast: number = 12,
    slow: number = 26,
    signal: number = 9
  ): MACDResult {
    if (closes.length < slow + signal) {
      return { dif: [], dea: [], macdBar: [], isGoldenCross: false, isDeathCross: false };
    }

    const emaFast = this.EMA(closes, fast);
    const emaSlow = this.EMA(closes, slow);
    const dif = emaFast.map((v, i) => v - emaSlow[i]);
    const dea = this.EMA(dif, signal);
    const macdBar = dif.map((v, i) => 2 * (v - dea[i]));

    const last = dif.length - 1;
    const isGoldenCross = last > 0 && dif[last - 1] <= dea[last - 1] && dif[last] > dea[last];
    const isDeathCross = last > 0 && dif[last - 1] >= dea[last - 1] && dif[last] < dea[last];

    return { dif, dea, macdBar, isGoldenCross, isDeathCross };
  }

  static calcKDJ(
    highs: number[],
    lows: number[],
    closes: number[],
    n: number = 9
  ): KDJResult {
    const k: number[] = [];
    const d: number[] = [];
    const j: number[] = [];

    for (let i = 0; i < closes.length; i++) {
      if (i < n - 1) { k.push(50); d.push(50); j.push(50); continue; }
      const h = Math.max(...highs.slice(i - n + 1, i + 1));
      const l = Math.min(...lows.slice(i - n + 1, i + 1));
      const rsv = h === l ? 50 : ((closes[i] - l) / (h - l)) * 100;
      const prevK = k.length > 0 ? k[k.length - 1] : 50;
      const prevD = d.length > 0 ? d[d.length - 1] : 50;
      k.push((2 / 3) * prevK + (1 / 3) * rsv);
      d.push((2 / 3) * prevD + (1 / 3) * k[k.length - 1]);
      j.push(3 * k[k.length - 1] - 2 * d[d.length - 1]);
    }

    const last = closes.length - 1;
    const isOverbought = j[last] > 100 && k[last] > 80 && d[last] > 80;
    const isOversold = j[last] < 0 && k[last] < 20 && d[last] < 20;

    return { k, d, j, isOverbought, isOversold };
  }

  static calcRSI(closes: number[], period: number = 14): number[] {
    const rsi: number[] = [];
    for (let i = 0; i < closes.length; i++) {
      if (i < period) { rsi.push(50); continue; }
      let avgGain = 0, avgLoss = 0;
      for (let j = i - period + 1; j <= i; j++) {
        const diff = closes[j] - closes[j - 1];
        if (diff > 0) avgGain += diff;
        else avgLoss += Math.abs(diff);
      }
      avgGain /= period;
      avgLoss /= period;
      rsi.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss));
    }
    return rsi;
  }

  static calcBollinger(
    closes: number[],
    period: number = 20,
    multiplier: number = 2
  ): BollingerResult {
    const ma: number[] = [];
    const upper: number[] = [];
    const lower: number[] = [];

    for (let i = 0; i < closes.length; i++) {
      if (i < period - 1) { ma.push(NaN); upper.push(NaN); lower.push(NaN); continue; }
      const slice = closes.slice(i - period + 1, i + 1);
      const mean = slice.reduce((s, v) => s + v, 0) / period;
      const std = Math.sqrt(slice.reduce((s, v) => s + (v - mean) ** 2, 0) / period);
      ma.push(mean);
      upper.push(mean + multiplier * std);
      lower.push(mean - multiplier * std);
    }

    const last = closes.length - 1;
    const isUpperTouch = closes[last] >= upper[last];
    const isLowerTouch = closes[last] <= lower[last];

    return { ma, upper, lower, isUpperTouch, isLowerTouch };
  }

  static calcVolumeMA(volumes: number[], period: number = 5): number {
    if (volumes.length < period) return 0;
    const slice = volumes.slice(-period);
    return slice.reduce((s, v) => s + v, 0) / period;
  }

  static calcAll(closes: number[], highs: number[], lows: number[], volumes: number[]): AllIndicatorResults {
    const rsi = this.calcRSI(closes);
    const latestRsi = rsi[rsi.length - 1] ?? 50;

    return {
      macd: this.calcMACD(closes),
      kdj: this.calcKDJ(highs, lows, closes),
      rsi: { values: rsi, isOverbought: latestRsi > 70, isOversold: latestRsi < 30, latest: latestRsi },
      bollinger: this.calcBollinger(closes),
      ma5: this.calcMA(closes, 5),
      ma10: this.calcMA(closes, 10),
      ma20: this.calcMA(closes, 20),
      ma60: this.calcMA(closes, 60),
      volumeMa: this.calcVolumeMA(volumes, 5),
    };
  }

  static calcSupportResistance(highs: number[], lows: number[], currentPrice: number): SupportResistanceResult {
    const lookback = 20;
    const recentHighs = highs.slice(-lookback);
    const recentLows = lows.slice(-lookback);

    const resistance = this.findCluster(recentHighs, 'max');
    const support = this.findCluster(recentLows, 'min');

    return {
      support: support ?? Math.min(...recentLows),
      resistance: resistance ?? Math.max(...recentHighs),
      supportDistancePct: support ? ((currentPrice - support) / currentPrice) * 100 : 0,
      resistanceDistancePct: resistance ? ((resistance - currentPrice) / currentPrice) * 100 : 0,
      currentPrice,
    };
  }

  private static findCluster(values: number[], mode: 'min' | 'max'): number | null {
    const sorted = [...values].sort((a, b) => mode === 'max' ? b - a : a - b);
    const threshold = mode === 'max' ? 0.005 : 0.005;

    for (const val of sorted) {
      let nearCount = 0;
      for (const v of values) {
        if (Math.abs(v - val) / val < threshold) nearCount++;
      }
      if (nearCount >= 2) return val;
    }
    return null;
  }
}
