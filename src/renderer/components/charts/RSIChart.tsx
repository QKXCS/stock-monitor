import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';

const DARK_BG = 'hsl(222.2, 84%, 4.9%)';
const DARK_CARD = 'hsl(222.2, 84%, 6.9%)';
const TEXT_COLOR = 'hsl(210, 40%, 98%)';
const MUTED = 'hsl(215, 20.2%, 65.1%)';
const BORDER = 'hsl(217.2, 32.6%, 17.5%)';

interface Props {
  rsi: number[];
  dates: string[];
}

export default function RSIChart({ rsi, dates }: Props) {
  const option = useMemo(() => {
    return {
      backgroundColor: DARK_CARD,
      title: { text: 'RSI (14)', left: 'center', top: 2, textStyle: { color: MUTED, fontSize: 11 } },
      tooltip: { trigger: 'axis', backgroundColor: DARK_BG, borderColor: BORDER, textStyle: { color: TEXT_COLOR, fontSize: 11 } },
      grid: { left: '3%', right: '3%', top: '16%', bottom: '8%' },
      xAxis: {
        type: 'category', data: dates,
        axisLine: { lineStyle: { color: BORDER } },
        axisLabel: { color: MUTED, fontSize: 9 },
      },
      yAxis: {
        type: 'value', min: 0, max: 100,
        splitLine: { lineStyle: { color: BORDER } },
        axisLabel: { color: MUTED, fontSize: 10 },
      },
      series: [
        {
          name: 'RSI', type: 'line', data: rsi, symbol: 'none',
          lineStyle: { width: 2, color: '#2196F3' },
          areaStyle: { color: 'rgba(33, 150, 243, 0.1)' },
        },
        {
          name: '超买70', type: 'line',
          data: Array(dates.length).fill(70), symbol: 'none',
          lineStyle: { width: 0.5, color: '#EF4444', type: 'dashed' }, silent: true,
        },
        {
          name: '超卖30', type: 'line',
          data: Array(dates.length).fill(30), symbol: 'none',
          lineStyle: { width: 0.5, color: '#22C55E', type: 'dashed' }, silent: true,
        },
        {
          name: '中线50', type: 'line',
          data: Array(dates.length).fill(50), symbol: 'none',
          lineStyle: { width: 0.5, color: MUTED, type: 'dotted' }, silent: true,
        },
      ],
    };
  }, [rsi, dates]);

  return (
    <div className="bg-card rounded-lg p-2 mb-2">
      <ReactECharts option={option} style={{ height: 180 }} notMerge lazyUpdate />
    </div>
  );
}
