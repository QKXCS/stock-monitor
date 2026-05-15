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

export interface SignalLog {
  id: number;
  code: string;
  period: string;
  signalType: string;
  signalName: string;
  direction: 'BUY' | 'SELL' | 'NEUTRAL';
  strength: number;
  detail: string;
  klineDate: string;
  createdAt: string;
}
