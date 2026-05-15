import React from 'react';
import type { KeySignals } from '../../../shared/types/analysis';

interface Props {
  signals: KeySignals;
}

const SignalItem = ({ label, value, detail }: { label: string; value: string; detail: string }) => (
  <div className="bg-card rounded-lg p-3">
    <div className="text-xs text-muted-foreground mb-1">{label}</div>
    <div className="text-sm font-medium">{value}</div>
    <div className="text-xs text-muted-foreground mt-0.5">{detail}</div>
  </div>
);

export default function SignalSummary({ signals }: Props) {
  return (
    <div>
      <h3 className="text-sm font-medium text-muted-foreground mb-2">关键信号</h3>
      <div className="grid grid-cols-2 gap-2">
        <SignalItem label="MACD" value={signals.macd.signal} detail={signals.macd.detail} />
        <SignalItem label="KDJ" value={signals.kdj.status} detail={signals.kdj.detail} />
        <SignalItem label="RSI" value={signals.rsi.status + ' ' + signals.rsi.value.toFixed(1)} detail={signals.rsi.detail} />
        <SignalItem label="成交量" value={signals.volume.trend} detail={signals.volume.detail} />
        <div className="col-span-2">
          <SignalItem label="布林带" value={signals.bollinger.position} detail={signals.bollinger.detail} />
        </div>
      </div>
    </div>
  );
}
