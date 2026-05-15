export interface KlineRow {
  id: number;
  code: string;
  period: string;
  trade_date: string;
  trade_time: string | null;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  amount: number;
  turnover: number | null;
  created_at: string;
}
