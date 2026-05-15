import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';

const DARK_BG = 'hsl(222.2, 84%, 4.9%)';
const DARK_CARD = 'hsl(222.2, 84%, 6.9%)';
const TEXT_COLOR = 'hsl(210, 40%, 98%)';
const MUTED = 'hsl(215, 20.2%, 65.1%)';
const BORDER = 'hsl(217.2, 32.6%, 17.5%)';

interface Props {
  k: number[];
  d: number[];
  j: number[];
  dates: string[];
}

export default function KDJChart({ k, d, j, dates }: Props) {
  const option = useMemo(() => {
    return {
      backgroundColor: DARK_CARD,
      title: { text: 'KDJ', left: 'center', top: 2, textStyle: { color: MUTED, fontSize: 11 } },
      tooltip: { trigger: 'axis', backgroundColor: DARK_BG, borderColor: BORDER, textStyle: { color: TEXT_COLOR, fontSize: 11 } },
      legend: { data: ['K', 'D', 'J'], bottom: 0, textStyle: { color: MUTED, fontSize: 10 }, itemWidth: 12, itemHeight: 8 },
      grid: { left: '3%', right: '3%', top: '16%', bottom: '14%' },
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
        { name: 'K', type: 'line', data: k, symbol: 'none', lineStyle: { width: 1.5, color: '#F5D547' } },
        { name: 'D', type: 'line', data: d, symbol: 'none', lineStyle: { width: 1.5, color: '#4FC3F7' } },
        { name: 'J', type: 'line', data: j, symbol: 'none', lineStyle: { width: 1.5, color: '#CE93D8' } },
        {
          name: '超买80', type: 'line',
          data: Array(dates.length).fill(80), symbol: 'none',
          lineStyle: { width: 0.5, color: '#EF4444', type: 'dashed' }, silent: true,
        },
        {
          name: '超卖20', type: 'line',
          data: Array(dates.length).fill(20), symbol: 'none',
          lineStyle: { width: 0.5, color: '#22C55E', type: 'dashed' }, silent: true,
        },
      ],
    };
  }, [k, d, j, dates]);

  return (
    <div className="bg-card rounded-lg p-2 mb-2">
      <ReactECharts option={option} style={{ height: 180 }} notMerge lazyUpdate />
    </div>
  );
}
