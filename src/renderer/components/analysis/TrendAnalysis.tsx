import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { TrendResults } from '../../../shared/types/analysis';

interface Props {
  trends: TrendResults;
}

const TrendRow = ({ label, trend }: { label: string; trend: { direction: string; strength: number; detail: string } }) => {
  const Icon = trend.direction === 'UP' ? TrendingUp : trend.direction === 'DOWN' ? TrendingDown : Minus;
  const color = trend.direction === 'UP' ? 'text-success' : trend.direction === 'DOWN' ? 'text-danger' : 'text-muted-foreground';

  return (
    <div className="flex items-center gap-3 py-2 border-b border-border last:border-0">
      <span className="text-xs text-muted-foreground w-16 shrink-0">{label}</span>
      <Icon size={16} className={color} />
      <span className={'text-sm font-medium ' + color}>
        {trend.direction === 'UP' ? '上涨' : trend.direction === 'DOWN' ? '下跌' : '横盘'}
      </span>
      <div className="flex-1 h-1.5 bg-muted/20 rounded-full overflow-hidden">
        <div
          className={'h-full rounded-full transition-all ' + (trend.direction === 'UP' ? 'bg-success' : trend.direction === 'DOWN' ? 'bg-danger' : 'bg-muted-foreground')}
          style={{ width: trend.strength + '%' }}
        />
      </div>
      <span className="text-xs text-muted-foreground">{trend.detail}</span>
    </div>
  );
};

export default function TrendAnalysis({ trends }: Props) {
  return (
    <div>
      <h3 className="text-sm font-medium text-muted-foreground mb-2">趋势分析</h3>
      <div className="bg-card rounded-lg p-3">
        <TrendRow label="短期 (5日)" trend={trends.shortTerm} />
        <TrendRow label="中期 (20日)" trend={trends.mediumTerm} />
        <TrendRow label="长期 (60日)" trend={trends.longTerm} />
      </div>
    </div>
  );
}
