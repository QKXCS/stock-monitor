import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';

const DARK_BG = 'hsl(222.2, 84%, 4.9%)';
const DARK_CARD = 'hsl(222.2, 84%, 6.9%)';
const TEXT_COLOR = 'hsl(210, 40%, 98%)';
const MUTED = 'hsl(215, 20.2%, 65.1%)';
const BORDER = 'hsl(217.2, 32.6%, 17.5%)';
const UP_COLOR = '#EF4444';
const DOWN_COLOR = '#22C55E';

interface Props {
  dif: number[];
  dea: number[];
  macdBar: number[];
  dates: string[];
}

export default function MACDChart({ dif, dea, macdBar, dates }: Props) {
  const option = useMemo(() => {
    const barColors = macdBar.map((v: number) => (v >= 0 ? UP_COLOR : DOWN_COLOR));

    return {
      backgroundColor: DARK_CARD,
      title: { text: 'MACD', left: 'center', top: 2, textStyle: { color: MUTED, fontSize: 11 } },
      tooltip: { trigger: 'axis', backgroundColor: DARK_BG, borderColor: BORDER, textStyle: { color: TEXT_COLOR, fontSize: 11 } },
      legend: { data: ['DIF', 'DEA', 'MACD'], bottom: 0, textStyle: { color: MUTED, fontSize: 10 }, itemWidth: 12, itemHeight: 8 },
      grid: { left: '3%', right: '3%', top: '16%', bottom: '14%' },
      xAxis: {
        type: 'category', data: dates,
        axisLine: { lineStyle: { color: BORDER } },
        axisLabel: { color: MUTED, fontSize: 9 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: BORDER } },
        axisLabel: { color: MUTED, fontSize: 10 },
      },
      series: [
        { name: 'DIF', type: 'line', data: dif, symbol: 'none', lineStyle: { width: 1.5, color: '#FFFFFF' } },
        { name: 'DEA', type: 'line', data: dea, symbol: 'none', lineStyle: { width: 1.5, color: '#F5D547' } },
        {
          name: 'MACD', type: 'bar',
          data: macdBar.map((v: number, i: number) => ({ value: v, itemStyle: { color: barColors[i] } })),
          barWidth: '60%',
        },
      ],
    };
  }, [dif, dea, macdBar, dates]);

  return (
    <div className="bg-card rounded-lg p-2 mb-2">
      <ReactECharts option={option} style={{ height: 180 }} notMerge lazyUpdate />
    </div>
  );
}
