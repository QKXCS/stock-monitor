import React from 'react';
import type { Recommendation } from '../../../shared/types/analysis';

const LABEL_COLORS: Record<string, { bg: string; text: string }> = {
  '强烈买入': { bg: 'bg-success/20', text: 'text-success' },
  '买入': { bg: 'bg-success/10', text: 'text-success' },
  '增持': { bg: 'bg-success/5', text: 'text-success' },
  '中性': { bg: 'bg-muted/10', text: 'text-muted-foreground' },
  '减持': { bg: 'bg-danger/5', text: 'text-danger' },
  '卖出': { bg: 'bg-danger/10', text: 'text-danger' },
  '强烈卖出': { bg: 'bg-danger/20', text: 'text-danger' },
};

interface Props {
  recommendation: Recommendation;
}

export default function RecommendationCard({ recommendation }: Props) {
  const colors = LABEL_COLORS[recommendation.label] || LABEL_COLORS['中性'];
  const barColor = recommendation.score >= 60 ? '#22C55E' : recommendation.score >= 45 ? '#F59E0B' : '#EF4444';

  return (
    <div className={'rounded-lg p-4 ' + colors.bg}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-muted-foreground">综合评分</span>
        <span className={'text-lg font-bold ' + colors.text}>{recommendation.label}</span>
      </div>
      <div className="flex items-center gap-3 mb-2">
        <div className="flex-1 h-3 bg-muted/20 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: recommendation.score + '%', backgroundColor: barColor }}
          />
        </div>
        <span className="text-sm font-mono font-bold" style={{ color: barColor }}>
          {recommendation.score}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">{recommendation.summary}</p>
      <div className="mt-2 text-xs text-muted-foreground">
        置信度: {recommendation.confidence}%
      </div>
    </div>
  );
}
