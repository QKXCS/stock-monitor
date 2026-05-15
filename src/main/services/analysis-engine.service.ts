import type { AllIndicatorResults, StockAnalysis, Recommendation, KeySignals, TrendResults, TrendResult } from '../../shared/types/analysis';
import { IndicatorEngine } from './indicator-engine.service';

export class AnalysisEngine {
  static analyze(
    allIndicators: AllIndicatorResults,
    closes: number[],
    highs: number[],
    lows: number[],
    volumes: number[],
  ): StockAnalysis {
    const currentPrice = closes[closes.length - 1] ?? 0;
    const supportResistance = IndicatorEngine.calcSupportResistance(highs, lows, currentPrice);
    const score = this.calcScore(allIndicators, closes, highs, lows, volumes, supportResistance);
    const trends = this.calcTrends(closes, allIndicators.ma5, allIndicators.ma10, allIndicators.ma20, allIndicators.ma60);
    const keySignals = this.buildKeySignals(allIndicators, volumes);
    const recommendation = this.buildRecommendation(score, allIndicators);

    return {
      recommendation,
      keySignals,
      supportResistance,
      trends,
      score,
      timestamp: Date.now(),
    };
  }

  private static calcScore(
    ind: AllIndicatorResults,
    closes: number[],
    _highs: number[],
    _lows: number[],
    volumes: number[],
    sr: { support: number; resistance: number },
  ): number {
    let score = 0;
    const currentPrice = closes[closes.length - 1] ?? 0;
    const len = closes.length;

    // 1. Trend Alignment (25%)
    let trendScore = 0;
    const last5 = ind.ma5[len - 1];
    const last10 = ind.ma10[len - 1];
    const last20 = ind.ma20[len - 1];
    const last60 = ind.ma60[len - 1];
    if (!isNaN(last5) && !isNaN(last10) && last5 > last10) trendScore += 5;
    if (!isNaN(last10) && !isNaN(last20) && last10 > last20) trendScore += 5;
    if (!isNaN(last20) && !isNaN(last60) && last20 > last60) trendScore += 5;
    if (!isNaN(last20) && currentPrice > last20) trendScore += 5;
    let upDays = 0;
    for (let i = Math.max(0, len - 5); i < len; i++) {
      if (i > 0 && closes[i] > closes[i - 1]) upDays++;
    }
    if (upDays >= 4) trendScore += 5;
    else if (upDays >= 3) trendScore += 3;
    else if (upDays >= 2) trendScore += 1;
    score += Math.min(25, trendScore);

    // 2. MACD Signal (20%)
    let macdScore = 0;
    const { dif, dea, macdBar, isGoldenCross, isDeathCross } = ind.macd;
    const difLast = dif[dif.length - 1];
    const deaLast = dea[dea.length - 1];
    const barLast = macdBar[macdBar.length - 1];
    const barPrev = macdBar[macdBar.length - 2];
    if (isGoldenCross) macdScore += 20;
    else if (isDeathCross) macdScore -= 10;
    if (!isNaN(difLast)) {
      if (difLast > deaLast) macdScore += 5;
      else macdScore -= 5;
      if (difLast > 0) macdScore += 3;
    }
    if (!isNaN(barLast) && !isNaN(barPrev) && barLast > barPrev) macdScore += 4;
    score += Math.max(-20, Math.min(20, macdScore));

    // 3. KDJ Position (15%)
    let kdjScore = 0;
    const jLast = ind.kdj.j[ind.kdj.j.length - 1];
    const kLast = ind.kdj.k[ind.kdj.k.length - 1];
    const dLast = ind.kdj.d[ind.kdj.d.length - 1];
    if (ind.kdj.isOversold) kdjScore += 15;
    else if (ind.kdj.isOverbought) kdjScore -= 10;
    else if (jLast < 30 && kLast < 30) kdjScore += 10;
    else if (jLast > 80 && kLast > 80) kdjScore -= 5;
    else if (kLast > dLast && jLast < 70) kdjScore += 7;
    else if (kLast < dLast && jLast > 30) kdjScore -= 3;
    score += Math.max(-15, Math.min(15, kdjScore));

    // 4. RSI Position (15%)
    let rsiScore = 0;
    const rsiLatest = ind.rsi.latest;
    if (rsiLatest < 30) rsiScore += 15;
    else if (rsiLatest < 40) rsiScore += 12;
    else if (rsiLatest < 50) rsiScore += 7;
    else if (rsiLatest < 60) rsiScore += 3;
    else if (rsiLatest > 80) rsiScore -= 12;
    else if (rsiLatest > 70) rsiScore -= 8;
    score += Math.max(-15, Math.min(15, rsiScore));

    // 5. Volume Confirmation (10%)
    let volScore = 0;
    const lastVolume = volumes[len - 1] ?? 0;
    const prevClose = closes[len - 2] ?? currentPrice;
    if (lastVolume > ind.volumeMa * 1.5) {
      if (currentPrice > prevClose) volScore += 7;
      else volScore -= 3;
    } else if (lastVolume > ind.volumeMa) {
      if (currentPrice > prevClose) volScore += 5;
      else volScore -= 1;
    }
    if (lastVolume > ind.volumeMa * 0.3 && currentPrice > prevClose) volScore += 3;
    score += Math.max(-10, Math.min(10, volScore));

    // 6. Bollinger Position (10%)
    let bollScore = 0;
    const { upper, lower, isUpperTouch, isLowerTouch } = ind.bollinger;
    const upperLast = upper[upper.length - 1];
    const lowerLast = lower[lower.length - 1];
    if (isLowerTouch) bollScore += 8;
    else if (!isNaN(lowerLast) && currentPrice < lowerLast * 1.02) bollScore += 6;
    if (isUpperTouch) bollScore -= 6;
    else if (!isNaN(upperLast) && currentPrice > upperLast * 0.98) bollScore -= 3;
    if (!isNaN(upperLast) && !isNaN(lowerLast)) {
      const midRange = (upperLast + lowerLast) / 2;
      if (currentPrice > midRange && currentPrice < midRange * 1.02) bollScore += 4;
    }
    score += Math.max(-10, Math.min(10, bollScore));

    // 7. Support/Resistance (5%)
    let srScore = 0;
    if (sr.support > 0) {
      const distToSupport = ((currentPrice - sr.support) / currentPrice) * 100;
      if (distToSupport < 3) srScore += 5;
      else if (distToSupport < 8) srScore += 2;
    }
    if (sr.resistance > 0) {
      const distToResistance = ((sr.resistance - currentPrice) / currentPrice) * 100;
      if (distToResistance < 2) srScore -= 3;
    }
    score += Math.max(-5, Math.min(5, srScore));

    return Math.max(0, Math.min(100, Math.round(score + 50)));
  }

  private static buildRecommendation(score: number, ind: AllIndicatorResults): Recommendation {
    let label: Recommendation['label'];
    if (score >= 75) label = '强烈买入';
    else if (score >= 62) label = '买入';
    else if (score >= 52) label = '增持';
    else if (score >= 45) label = '中性';
    else if (score >= 35) label = '减持';
    else if (score >= 25) label = '卖出';
    else label = '强烈卖出';

    const difLast = ind.macd.dif[ind.macd.dif.length - 1];
    const deaLast = ind.macd.dea[ind.macd.dea.length - 1];
    const parts: string[] = [];

    if (ind.macd.isGoldenCross) parts.push('MACD金叉');
    else if (ind.macd.isDeathCross) parts.push('MACD死叉');
    else if (!isNaN(difLast) && difLast > deaLast) parts.push('MACD多头排列');
    else parts.push('MACD空头排列');

    if (ind.kdj.isOversold) parts.push('KDJ超卖');
    else if (ind.kdj.isOverbought) parts.push('KDJ超买');

    if (ind.rsi.isOversold) parts.push('RSI超卖');
    else if (ind.rsi.isOverbought) parts.push('RSI超买');

    const summary = parts.length > 0 ? parts.join('，') + '。' : '指标中性，建议观望。';
    const confidence = Math.min(100, 50 + Math.abs(score - 50));

    return { label, score, confidence, summary };
  }

  private static buildKeySignals(ind: AllIndicatorResults, volumes: number[]): KeySignals {
    const difLast = ind.macd.dif[ind.macd.dif.length - 1];
    const deaLast = ind.macd.dea[ind.macd.dea.length - 1];
    let macdSignal: string;
    let macdDetail: string;
    if (ind.macd.isGoldenCross) { macdSignal = '金叉'; macdDetail = 'DIF上穿DEA，看涨信号'; }
    else if (ind.macd.isDeathCross) { macdSignal = '死叉'; macdDetail = 'DIF下穿DEA，看跌信号'; }
    else if (!isNaN(difLast) && difLast > deaLast) { macdSignal = '多头'; macdDetail = 'DIF在DEA上方运行'; }
    else { macdSignal = '空头'; macdDetail = 'DIF在DEA下方运行'; }

    const jLast = ind.kdj.j[ind.kdj.j.length - 1];
    let kdjStatus: string;
    let kdjDetail: string;
    if (ind.kdj.isOverbought) { kdjStatus = '超买'; kdjDetail = 'J值' + jLast.toFixed(1) + '处于高位'; }
    else if (ind.kdj.isOversold) { kdjStatus = '超卖'; kdjDetail = 'J值' + jLast.toFixed(1) + '处于低位'; }
    else if (jLast > 50) { kdjStatus = '偏强'; kdjDetail = 'J值' + jLast.toFixed(1) + '偏强区域'; }
    else { kdjStatus = '偏弱'; kdjDetail = 'J值' + jLast.toFixed(1) + '偏弱区域'; }

    const rsiLatest = ind.rsi.latest;
    let rsiStatus: string;
    let rsiDetail: string;
    if (ind.rsi.isOverbought) { rsiStatus = '超买'; rsiDetail = 'RSI(' + rsiLatest.toFixed(1) + ')超买，注意回调'; }
    else if (ind.rsi.isOversold) { rsiStatus = '超卖'; rsiDetail = 'RSI(' + rsiLatest.toFixed(1) + ')超卖，可能反弹'; }
    else if (rsiLatest > 50) { rsiStatus = '偏强'; rsiDetail = 'RSI(' + rsiLatest.toFixed(1) + ')偏强'; }
    else { rsiStatus = '偏弱'; rsiDetail = 'RSI(' + rsiLatest.toFixed(1) + ')偏弱'; }

    const len = volumes.length;
    const lastVol = volumes[len - 1] ?? 0;
    const prevCloses = len > 1 ? (ind.ma5[len - 1] ?? 0) > (ind.ma5[len - 2] ?? 0) : false;
    let volTrend: string;
    let volDetail: string;
    if (lastVol > ind.volumeMa * 1.5 && prevCloses) { volTrend = '放量上涨'; volDetail = '成交量显著放大配合上涨'; }
    else if (lastVol > ind.volumeMa * 1.5) { volTrend = '放量下跌'; volDetail = '成交量放大但价格走弱'; }
    else if (lastVol < ind.volumeMa * 0.5) { volTrend = '缩量'; volDetail = '成交量萎缩，交投清淡'; }
    else { volTrend = '正常'; volDetail = '成交量处于正常水平'; }

    const { upper, lower, isUpperTouch, isLowerTouch } = ind.bollinger;
    const upperLast = upper[upper.length - 1];
    const lowerLast = lower[lower.length - 1];
    const currentPrice = ind.ma5[ind.ma5.length - 1] ?? 0;
    let bollPosition: string;
    let bollDetail: string;
    if (isUpperTouch) { bollPosition = '上轨附近'; bollDetail = '价格触及布林上轨，注意压力'; }
    else if (isLowerTouch) { bollPosition = '下轨附近'; bollDetail = '价格触及布林下轨，注意支撑'; }
    else if (!isNaN(upperLast) && currentPrice > upperLast * 0.97) { bollPosition = '上轨附近'; bollDetail = '价格接近布林上轨'; }
    else if (!isNaN(lowerLast) && currentPrice < lowerLast * 1.03) { bollPosition = '下轨附近'; bollDetail = '价格接近布林下轨'; }
    else { bollPosition = '中轨附近'; bollDetail = '价格在布林中轨附近运行'; }

    return {
      macd: { signal: macdSignal, detail: macdDetail },
      kdj: { status: kdjStatus, detail: kdjDetail },
      rsi: { status: rsiStatus, value: rsiLatest, detail: rsiDetail },
      volume: { trend: volTrend, detail: volDetail },
      bollinger: { position: bollPosition, detail: bollDetail },
    };
  }

  static calcTrends(
    closes: number[],
    ma5: number[],
    ma10: number[],
    ma20: number[],
    ma60: number[],
  ): TrendResults {
    return {
      shortTerm: this.calcSingleTrend(closes, ma5, 5),
      mediumTerm: this.calcSingleTrend(closes, ma20, 20),
      longTerm: this.calcSingleTrend(closes, ma60, 60),
    };
  }

  private static calcSingleTrend(closes: number[], ma: number[], period: number): TrendResult {
    const len = closes.length;
    if (len < period + 3) return { direction: 'FLAT', strength: 0, detail: '数据不足' };

    const recentCloses = closes.slice(-period);
    const firstClose = recentCloses[0];
    const lastClose = recentCloses[recentCloses.length - 1];
    const changePct = firstClose > 0 ? ((lastClose - firstClose) / firstClose) * 100 : 0;

    const maRecent = ma.slice(-period).filter((v: number) => !isNaN(v));
    const maUp = maRecent.length >= 2 && maRecent[maRecent.length - 1] > maRecent[0];

    let direction: 'UP' | 'DOWN' | 'FLAT';
    let strength: number;
    let detail: string;

    if (changePct > 2 && maUp) { direction = 'UP'; strength = Math.min(100, Math.round(changePct * 10)); detail = '近' + period + '日上涨' + changePct.toFixed(1) + '%'; }
    else if (changePct > 0.5) { direction = 'UP'; strength = Math.round(changePct * 8); detail = '近' + period + '日小幅上涨' + changePct.toFixed(1) + '%'; }
    else if (changePct < -2 && !maUp) { direction = 'DOWN'; strength = Math.min(100, Math.round(Math.abs(changePct) * 10)); detail = '近' + period + '日下跌' + Math.abs(changePct).toFixed(1) + '%'; }
    else if (changePct < -0.5) { direction = 'DOWN'; strength = Math.round(Math.abs(changePct) * 8); detail = '近' + period + '日小幅下跌' + Math.abs(changePct).toFixed(1) + '%'; }
    else { direction = 'FLAT'; strength = Math.round(50 - Math.abs(changePct) * 5); detail = '近' + period + '日横盘整理'; }

    return { direction, strength, detail };
  }
}
