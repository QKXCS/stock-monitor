import React from 'react';

interface Props {
  support: number;
  resistance: number;
  supportDistancePct: number;
  resistanceDistancePct: number;
  currentPrice: number;
}

export default function SupportResistance({ support, resistance, supportDistancePct, resistanceDistancePct, currentPrice }: Props) {
  return (
    <div>
      <h3 className="text-sm font-medium text-muted-foreground mb-2">支撑与阻力</h3>
      <div className="bg-card rounded-lg p-3">
        <div className="flex items-center justify-between mb-3">
          <div className="text-center flex-1">
            <div className="text-xs text-muted-foreground mb-1">阻力位</div>
            <div className="text-sm font-mono text-danger font-bold">{resistance.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground">距离 {resistanceDistancePct.toFixed(1)}%</div>
          </div>
          <div className="text-center px-4">
            <div className="text-xs text-muted-foreground mb-1">现价</div>
            <div className="text-lg font-mono font-bold">{currentPrice.toFixed(2)}</div>
          </div>
          <div className="text-center flex-1">
            <div className="text-xs text-muted-foreground mb-1">支撑位</div>
            <div className="text-sm font-mono text-success font-bold">{support.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground">距离 {supportDistancePct.toFixed(1)}%</div>
          </div>
        </div>
      </div>
    </div>
  );
}
