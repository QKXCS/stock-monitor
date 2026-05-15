import React from 'react';
import type { StockAnalysis } from '../../../shared/types/analysis';
import RecommendationCard from './RecommendationCard';
import SignalSummary from './SignalSummary';
import SupportResistance from './SupportResistance';
import TrendAnalysis from './TrendAnalysis';

interface Props {
  analysis: StockAnalysis;
}

export default function AnalysisPanel({ analysis }: Props) {
  return (
    <div className="space-y-4 mt-4">
      <h2 className="text-sm font-medium text-muted-foreground">智能分析</h2>
      <RecommendationCard recommendation={analysis.recommendation} />
      <SignalSummary signals={analysis.keySignals} />
      <SupportResistance
        support={analysis.supportResistance.support}
        resistance={analysis.supportResistance.resistance}
        supportDistancePct={analysis.supportResistance.supportDistancePct}
        resistanceDistancePct={analysis.supportResistance.resistanceDistancePct}
        currentPrice={analysis.supportResistance.currentPrice}
      />
      <TrendAnalysis trends={analysis.trends} />
    </div>
  );
}
