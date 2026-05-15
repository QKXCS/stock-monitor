export interface SignalLogRow {
  id: number;
  code: string;
  period: string;
  signal_type: string;
  signal_name: string;
  direction: string;
  strength: number;
  detail: string | null;
  kline_date: string;
  created_at: string;
}
