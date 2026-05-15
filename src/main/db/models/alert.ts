export interface AlertRuleRow {
  id: number;
  name: string;
  code: string | null;
  rule_type: string;
  rule_config: string;
  severity: string;
  is_enabled: number;
  cooldown_sec: number;
  last_triggered: string | null;
  created_at: string;
  updated_at: string;
}

export interface AlertLogRow {
  id: number;
  rule_id: number | null;
  code: string;
  name: string;
  rule_type: string;
  severity: string;
  title: string;
  message: string;
  trigger_value: number | null;
  trigger_time: string;
  is_read: number;
  created_at: string;
}
