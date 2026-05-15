import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import type { BollingerResult } from '../../../shared/types/indicator';

const DARK_BG = 'hsl(222.2, 84%, 4.9%)';
const DARK_CARD = 'hsl(222.2, 84%, 6.9%)';
const TEXT_COLOR = 'hsl(210, 40%, 98%)';
const MUTED = 'hsl(215, 20.2%, 65.1%)';
const BORDER = 'hsl(217.2, 32.6%, 17.5%)';
const UP_COLOR = '#EF4444';
const DOWN_COLOR = '#22C55E';

interface Props {
  klineData: any[];
  dates: string[];
  ma5: number[];
  ma10: number[];
  ma20: number[];
  ma60: number[];
  bollinger: BollingerResult | null;
  showBollinger: boolean;
}

export default function CandlestickChart({
  klineData, dates, ma5, ma10, ma20, ma60, bollinger, showBollinger,
}: Props) {
  const option = useMemo(() => {
    if (!klineData.length) return {};

    const ohlc = klineData.map((d: any) => [d.open, d.close, d.low, d.high]);
    const volumes = klineData.map((d: any) => d.volume);
    const volumeColors = klineData.map((d: any) => (d.close >= d.open ? UP_COLOR : DOWN_COLOR));

    const series: any[] = [
      {
        name: 'K线',
        type: 'candlestick',
        data: ohlc,
        itemStyle: {
          color: UP_COLOR,
          color0: DOWN_COLOR,
          borderColor: UP_COLOR,
          borderColor0: DOWN_COLOR,
        },
      },
      { name: 'MA5', type: 'line', data: ma5, smooth: true, symbol: 'none', lineStyle: { width: 1, color: '#F5D547' } },
      { name: 'MA10', type: 'line', data: ma10, smooth: true, symbol: 'none', lineStyle: { width: 1, color: '#4FC3F7' } },
      { name: 'MA20', type: 'line', data: ma20, smooth: true, symbol: 'none', lineStyle: { width: 1, color: '#CE93D8' } },
      { name: 'MA60', type: 'line', data: ma60, smooth: true, symbol: 'none', lineStyle: { width: 1, color: '#EF5350' } },
    ];

    if (showBollinger && bollinger) {
      series.push(
        { name: 'BOLL上轨', type: 'line', data: bollinger.upper, symbol: 'none', lineStyle: { width: 1, color: '#FF9800', type: 'dashed' } },
        { name: 'BOLL中轨', type: 'line', data: bollinger.ma, symbol: 'none', lineStyle: { width: 1, color: '#FF9800' } },
        { name: 'BOLL下轨', type: 'line', data: bollinger.lower, symbol: 'none', lineStyle: { width: 1, color: '#FF9800', type: 'dashed' } },
      );
    }

    return {
      backgroundColor: DARK_CARD,
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'cross' },
        backgroundColor: DARK_BG,
        borderColor: BORDER,
        textStyle: { color: TEXT_COLOR, fontSize: 12 },
      },
      legend: {
        data: ['K线', 'MA5', 'MA10', 'MA20', 'MA60'],
        top: 0,
        textStyle: { color: MUTED, fontSize: 10 },
        itemWidth: 14,
        itemHeight: 8,
      },
      grid: [
        { left: '3%', right: '3%', top: '10%', height: '55%' },
        { left: '3%', right: '3%', top: '72%', height: '18%' },
      ],
      xAxis: [
        {
          type: 'category',
          data: dates,
          axisLine: { lineStyle: { color: BORDER } },
          axisLabel: { color: MUTED, fontSize: 10 },
          gridIndex: 0,
        },
        {
          type: 'category',
          data: dates,
          axisLine: { lineStyle: { color: BORDER } },
          axisLabel: { show: false },
          gridIndex: 1,
        },
      ],
      yAxis: [
        {
          type: 'value',
          scale: true,
          splitLine: { lineStyle: { color: BORDER } },
          axisLabel: { color: MUTED, fontSize: 10 },
          gridIndex: 0,
        },
        {
          type: 'value',
          scale: true,
          splitLine: { lineStyle: { color: BORDER } },
          axisLabel: { color: MUTED, fontSize: 10 },
          gridIndex: 1,
        },
      ],
      series: [
        ...series,
        {
          name: '成交量',
          type: 'bar',
          xAxisIndex: 1,
          yAxisIndex: 1,
          data: volumes.map((v: number, i: number) => ({
            value: v,
            itemStyle: { color: volumeColors[i] },
          })),
        },
      ],
      dataZoom: [
        { type: 'inside', xAxisIndex: [0, 1], start: 50, end: 100 },
        { type: 'slider', xAxisIndex: [0, 1], start: 50, end: 100, bottom: 0, height: 20, borderColor: BORDER, backgroundColor: DARK_BG, fillerColor: 'rgba(79, 129, 189, 0.2)' },
      ],
    };
  }, [klineData, dates, ma5, ma10, ma20, ma60, bollinger, showBollinger]);

  if (!klineData.length) {
    return <div className="bg-card rounded-lg p-4 text-center text-muted-foreground text-sm">暂无K线数据</div>;
  }

  return (
    <div className="bg-card rounded-lg p-2 mb-2">
      <ReactECharts option={option} style={{ height: 400 }} notMerge lazyUpdate />
    </div>
  );
}
