import { alertDAO } from '../db/dao/alert.dao';
import { klineDAO } from '../db/dao/kline.dao';
import { signalDAO } from '../db/dao/signal.dao';
import { IndicatorEngine } from './indicator-engine.service';
import { AlertRuleRow } from '../db/models/alert';
import { KlineRow } from '../db/models/kline';
import { eventBus } from '../utils/event-bus';
import { logger } from '../utils/logger';

interface DetectionResult {
  ruleId: number;
  code: string;
  name: string;
  triggered: boolean;
  title?: string;
  message?: string;
  triggerValue?: number;
}

interface QuoteSnapshot {
  code: string;
  name: string;
  price: number;
  changePct: number;
  volume: number;
}

export class AlertEngine {
  private cooldowns: Map<string, number> = new Map();
  private rulesCache: AlertRuleRow[] = [];
  private cacheExpiry: number = 0;

  private getRules(): AlertRuleRow[] {
    if (Date.now() > this.cacheExpiry) {
      this.rulesCache = alertDAO.getEnabledRules();
      this.cacheExpiry = Date.now() + 30000;
    }
    return this.rulesCache;
  }

  refreshRules(): void {
    this.cacheExpiry = 0;
  }

  processQuote(quote: QuoteSnapshot): DetectionResult[] {
    const results: DetectionResult[] = [];
    for (const rule of this.getRules()) {
      if (!rule.is_enabled) continue;
      if (rule.code && rule.code !== quote.code) continue;

      const cooldownKey = rule.id + ':' + quote.code;
      const lastTrigger = this.cooldowns.get(cooldownKey);
      if (lastTrigger && Date.now() - lastTrigger < rule.cooldown_sec * 1000) continue;

      const result = this.evaluateQuoteRule(rule, quote);
      if (result.triggered) {
        this.cooldowns.set(cooldownKey, Date.now());
        this.fireAlert(rule, result);
        results.push(result);
      }
    }
    return results;
  }

  processKline(code: string, period: string, klines: KlineRow[]): void {
    if (klines.length < 30) return;

    const closes = klines.map(function(k) { return k.close; });
    const highs = klines.map(function(k) { return k.high; });
    const lows = klines.map(function(k) { return k.low; });
    const volumes = klines.map(function(k) { return k.volume; });

    for (const rule of this.getRules()) {
      if (!rule.is_enabled) continue;
      if (rule.code && rule.code !== code) continue;

      const cooldownKey = rule.id + ':' + code;
      const lastTrigger = this.cooldowns.get(cooldownKey);
      if (lastTrigger && Date.now() - lastTrigger < rule.cooldown_sec * 1000) continue;

      const result = this.evaluateIndicatorRule(rule, code, period, closes, highs, lows, volumes, klines);
      if (result.triggered) {
        this.cooldowns.set(cooldownKey, Date.now());
        this.fireAlert(rule, result);
      }
    }
  }

  private evaluateQuoteRule(rule: AlertRuleRow, quote: QuoteSnapshot): DetectionResult {
    const base = { ruleId: rule.id, code: quote.code, name: quote.name, triggered: false };
    try {
      switch (rule.rule_type) {
        case 'PRICE_CHANGE_PCT': return this.checkPriceChange(rule, quote, base);
        case 'VOLUME_SURGE': return this.checkVolumeSurge(rule, quote, base, true);
        case 'VOLUME_SHRINK': return this.checkVolumeSurge(rule, quote, base, false);
        default: return base;
      }
    } catch (e) {
      logger.error('AlertEngine error: ' + rule.rule_type, { error: String(e) });
      return base;
    }
  }

  private evaluateIndicatorRule(
    rule: AlertRuleRow,
    code: string,
    period: string,
    closes: number[],
    highs: number[],
    lows: number[],
    _volumes: number[],
    klines: KlineRow[]
  ): DetectionResult {
    const base = { ruleId: rule.id, code: code, name: code, triggered: false };
    const lastDate = klines[klines.length - 1].trade_date;

    try {
      switch (rule.rule_type) {
        case 'MACD_GOLDEN_CROSS': {
          const macd = IndicatorEngine.calcMACD(closes);
          if (macd.isGoldenCross) {
            signalDAO.insertSignal({
              code: code,
              period: period,
              signalType: 'MACD_GOLDEN_CROSS',
              signalName: 'MACD金叉',
              direction: 'BUY',
              strength: 70,
              detail: JSON.stringify({
                dif: macd.dif[macd.dif.length - 1],
                dea: macd.dea[macd.dea.length - 1]
              }),
              klineDate: lastDate,
            });
            return {
              ...base, triggered: true,
              title: '[' + code + '] MACD金叉',
              message: 'DIF上穿DEA，看涨信号',
              triggerValue: macd.dif[macd.dif.length - 1]
            };
          }
          return base;
        }
        case 'MACD_DEATH_CROSS': {
          const macd = IndicatorEngine.calcMACD(closes);
          if (macd.isDeathCross) {
            signalDAO.insertSignal({
              code: code,
              period: period,
              signalType: 'MACD_DEATH_CROSS',
              signalName: 'MACD死叉',
              direction: 'SELL',
              strength: 70,
              detail: JSON.stringify({
                dif: macd.dif[macd.dif.length - 1],
                dea: macd.dea[macd.dea.length - 1]
              }),
              klineDate: lastDate,
            });
            return {
              ...base, triggered: true,
              title: '[' + code + '] MACD死叉',
              message: 'DIF下穿DEA，看跌信号',
              triggerValue: macd.dif[macd.dif.length - 1]
            };
          }
          return base;
        }
        case 'KDJ_OVERBOUGHT':
        case 'KDJ_OVERSOLD': {
          const kdj = IndicatorEngine.calcKDJ(highs, lows, closes);
          const config = JSON.parse(rule.rule_config || '{}');
          const threshold = config.threshold || 80;
          const lastK = kdj.k[kdj.k.length - 1];
          const lastD = kdj.d[kdj.d.length - 1];
          const lastJ = kdj.j[kdj.j.length - 1];

          if (rule.rule_type === 'KDJ_OVERBOUGHT' && lastK > threshold && lastD > threshold) {
            signalDAO.insertSignal({
              code: code,
              period: period,
              signalType: 'KDJ_OVERBOUGHT',
              signalName: 'KDJ超买',
              direction: 'SELL',
              strength: 60,
              detail: JSON.stringify({ k: lastK, d: lastD, j: lastJ }),
              klineDate: lastDate,
            });
            return {
              ...base, triggered: true,
              title: '[' + code + '] KDJ超买',
              message: 'K:' + lastK.toFixed(1) + ' D:' + lastD.toFixed(1) + ' J:' + lastJ.toFixed(1),
              triggerValue: lastJ
            };
          }
          if (rule.rule_type === 'KDJ_OVERSOLD' && lastK < (100 - threshold) && lastD < (100 - threshold)) {
            signalDAO.insertSignal({
              code: code,
              period: period,
              signalType: 'KDJ_OVERSOLD',
              signalName: 'KDJ超卖',
              direction: 'BUY',
              strength: 60,
              detail: JSON.stringify({ k: lastK, d: lastD, j: lastJ }),
              klineDate: lastDate,
            });
            return {
              ...base, triggered: true,
              title: '[' + code + '] KDJ超卖',
              message: 'K:' + lastK.toFixed(1) + ' D:' + lastD.toFixed(1) + ' J:' + lastJ.toFixed(1),
              triggerValue: lastJ
            };
          }
          return base;
        }
        case 'RSI_OVERBOUGHT':
        case 'RSI_OVERSOLD': {
          const rsiValues = IndicatorEngine.calcRSI(closes);
          const lastRSI = rsiValues[rsiValues.length - 1];
          const config = JSON.parse(rule.rule_config || '{}');
          const threshold = config.threshold || 70;

          if (rule.rule_type === 'RSI_OVERBOUGHT' && lastRSI > threshold) {
            signalDAO.insertSignal({
              code: code,
              period: period,
              signalType: 'RSI_OVERBOUGHT',
              signalName: 'RSI超买',
              direction: 'SELL',
              strength: 55,
              detail: JSON.stringify({ rsi: lastRSI }),
              klineDate: lastDate,
            });
            return {
              ...base, triggered: true,
              title: '[' + code + '] RSI超买',
              message: 'RSI: ' + lastRSI.toFixed(1),
              triggerValue: lastRSI
            };
          }
          if (rule.rule_type === 'RSI_OVERSOLD' && lastRSI < (100 - threshold)) {
            signalDAO.insertSignal({
              code: code,
              period: period,
              signalType: 'RSI_OVERSOLD',
              signalName: 'RSI超卖',
              direction: 'BUY',
              strength: 55,
              detail: JSON.stringify({ rsi: lastRSI }),
              klineDate: lastDate,
            });
            return {
              ...base, triggered: true,
              title: '[' + code + '] RSI超卖',
              message: 'RSI: ' + lastRSI.toFixed(1),
              triggerValue: lastRSI
            };
          }
          return base;
        }
        case 'BOLL_BREAKOUT': {
          const boll = IndicatorEngine.calcBollinger(closes);
          if (boll.isUpperTouch) {
            signalDAO.insertSignal({
              code: code,
              period: period,
              signalType: 'BOLL_UPPER_TOUCH',
              signalName: '布林带上轨突破',
              direction: 'SELL',
              strength: 50,
              detail: JSON.stringify({
                upper: boll.upper[boll.upper.length - 1],
                close: closes[closes.length - 1]
              }),
              klineDate: lastDate,
            });
            return {
              ...base, triggered: true,
              title: '[' + code + '] 突破布林带上轨',
              message: '价格触及上轨',
              triggerValue: closes[closes.length - 1]
            };
          }
          if (boll.isLowerTouch) {
            signalDAO.insertSignal({
              code: code,
              period: period,
              signalType: 'BOLL_LOWER_TOUCH',
              signalName: '布林带下轨支撑',
              direction: 'BUY',
              strength: 50,
              detail: JSON.stringify({
                lower: boll.lower[boll.lower.length - 1],
                close: closes[closes.length - 1]
              }),
              klineDate: lastDate,
            });
            return {
              ...base, triggered: true,
              title: '[' + code + '] 触及布林带下轨',
              message: '价格触及下轨支撑',
              triggerValue: closes[closes.length - 1]
            };
          }
          return base;
        }
        default: return base;
      }
    } catch (e) {
      logger.error('AlertEngine indicator error: ' + rule.rule_type, { error: String(e) });
      return base;
    }
  }

  private checkPriceChange(rule: AlertRuleRow, quote: QuoteSnapshot, base: DetectionResult): DetectionResult {
    const config = JSON.parse(rule.rule_config || '{}');
    const threshold = config.threshold || 5;
    const direction = config.direction || 'BOTH';
    const pct = quote.changePct;

    const triggered =
      (direction === 'UP' && pct >= threshold) ||
      (direction === 'DOWN' && pct <= -threshold) ||
      (direction === 'BOTH' && Math.abs(pct) >= threshold);

    if (!triggered) return base;
    const label = pct > 0 ? '大幅上涨' : '大幅下跌';
    return {
      ...base, triggered: true,
      title: '[' + quote.name + '] ' + label + ' ' + Math.abs(pct).toFixed(2) + '%',
      message: '当前价 ' + quote.price + '，涨跌 ' + (pct > 0 ? '+' : '') + pct.toFixed(2) + '%',
      triggerValue: pct,
    };
  }

  private checkVolumeSurge(rule: AlertRuleRow, quote: QuoteSnapshot, base: DetectionResult, isSurge: boolean): DetectionResult {
    const config = JSON.parse(rule.rule_config || '{}');
    const comparePeriod = config.comparePeriod || 5;
    const multiple = config.multiple || (isSurge ? 2 : 0.5);

    const recentVolumes = klineDAO.getRecentVolumes(quote.code, 'day', comparePeriod + 1);
    if (recentVolumes.length <= 1) return base;

    const avgVolume = recentVolumes.slice(1).reduce(function(s, r) { return s + r.volume; }, 0) / (recentVolumes.length - 1);
    if (avgVolume === 0) return base;

    const ratio = quote.volume / avgVolume;
    const triggered = isSurge ? ratio >= multiple : ratio <= multiple;

    if (!triggered) return base;

    const label = isSurge ? '突增' : '萎缩';
    return {
      ...base, triggered: true,
      title: '[' + quote.name + '] 成交量' + label,
      message: '当前量' + quote.volume + '，' + comparePeriod + '日均量' + avgVolume.toFixed(0) + '，比例' + ratio.toFixed(1) + '倍',
      triggerValue: ratio,
    };
  }

  private fireAlert(rule: AlertRuleRow, result: DetectionResult): void {
    alertDAO.updateLastTriggered(rule.id);
    const log = alertDAO.insertLog({
      ruleId: rule.id,
      code: result.code,
      name: result.name,
      ruleType: rule.rule_type,
      severity: rule.severity,
      title: result.title || '',
      message: result.message || '',
      triggerValue: result.triggerValue ?? null,
    });
    eventBus.emit('alert:triggered', log);
    logger.info('Alert triggered: ' + result.title);
  }
}

export const alertEngine = new AlertEngine();
