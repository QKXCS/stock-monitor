import React from 'react';
import type { KlinePeriod } from '../../../shared/types/market';

const PERIODS: { value: KlinePeriod; label: string }[] = [
  { value: 'day', label: '日K' },
  { value: 'week', label: '周K' },
  { value: 'month', label: '月K' },
];

interface Props {
  value: KlinePeriod;
  onChange: (p: KlinePeriod) => void;
}

export default function PeriodSelector({ value, onChange }: Props) {
  return (
    <div className="flex gap-1 mb-3">
      {PERIODS.map((p) => (
        <button
          key={p.value}
          onClick={() => onChange(p.value)}
          className={
            'px-3 py-1 rounded text-xs transition-colors ' +
            (value === p.value
              ? 'bg-primary text-primary-foreground'
              : 'bg-card hover:bg-muted text-muted-foreground')
          }
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
