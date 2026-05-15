export type RuleType =
  | 'PRICE_CHANGE_PCT'
  | 'VOLUME_SURGE'
  | 'VOLUME_SHRINK'
  | 'MACD_GOLDEN_CROSS'
  | 'MACD_DEATH_CROSS'
  | 'KDJ_OVERBOUGHT'
  | 'KDJ_OVERSOLD'
  | 'RSI_OVERBOUGHT'
  | 'RSI_OVERSOLD'
  | 'BOLL_BREAKOUT'
  | 'SUPPORT_BREAK'
  | 'RESISTANCE_BREAK'
  | 'CAPITAL_INFLOW'
  | 'CAPITAL_OUTFLOW'
  | 'NORTH_INFLOW'
  | 'VOLUME_PRICE_DIVERG';

export type Severity = 'INFO' | 'WARNING' | 'CRITICAL';

export interface AlertRule {
  id: number;
  name: string;
  code: string | null;
  ruleType: RuleType;
  ruleConfig: string;
  severity: Severity;
  isEnabled: boolean;
  cooldownSec: number;
  lastTriggered: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AlertRuleInput {
  name: string;
  code?: string | null;
  ruleType: RuleType;
  ruleConfig: Record<string, unknown>;
  severity?: Severity;
  cooldownSec?: number;
}

export interface AlertLog {
  id: number;
  ruleId: number | null;
  code: string;
  name: string;
  ruleType: string;
  severity: string;
  title: string;
  message: string;
  triggerValue: number | null;
  triggerTime: string;
  isRead: boolean;
  createdAt: string;
}

export interface PriceChangeConfig {
  threshold: number;
  withinMinutes: number;
  direction: 'UP' | 'DOWN' | 'BOTH';
}

export interface VolumeSurgeConfig {
  comparePeriod: number;
  multiple: number;
}
