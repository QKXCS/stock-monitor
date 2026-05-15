import { getDb } from '../connection';
import { AlertRuleRow, AlertLogRow } from '../models/alert';

export class AlertDAO {
  getRules(): AlertRuleRow[] {
    return getDb().prepare('SELECT * FROM alert_rules ORDER BY id DESC').all() as unknown as AlertRuleRow[];
  }

  getEnabledRules(): AlertRuleRow[] {
    return getDb().prepare('SELECT * FROM alert_rules WHERE is_enabled = 1').all() as unknown as AlertRuleRow[];
  }

  getRule(id: number): AlertRuleRow | undefined {
    return getDb().prepare('SELECT * FROM alert_rules WHERE id = ?').get(id) as unknown as AlertRuleRow | undefined;
  }

  insertRule(name: string, code: string | null, ruleType: string, ruleConfig: string, severity: string, cooldownSec: number): AlertRuleRow {
    const stmt = getDb().prepare(
      'INSERT INTO alert_rules (name, code, rule_type, rule_config, severity, cooldown_sec) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const result = stmt.run(name, code, ruleType, ruleConfig, severity, cooldownSec);
    return this.getRule(Number(result.lastInsertRowid))!;
  }

  updateRule(id: number, updates: Record<string, unknown>): void {
    const fields: string[] = [];
    const values: unknown[] = [];
    for (const [key, value] of Object.entries(updates)) {
      fields.push(`${key} = ?`);
      values.push(value);
    }
    if (fields.length === 0) return;
    fields.push("updated_at = datetime('now', 'localtime')");
    values.push(id);
    getDb().prepare(`UPDATE alert_rules SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  }

  deleteRule(id: number): void {
    getDb().prepare('DELETE FROM alert_rules WHERE id = ?').run(id);
  }

  updateLastTriggered(id: number): void {
    getDb().prepare(
      "UPDATE alert_rules SET last_triggered = datetime('now', 'localtime') WHERE id = ?"
    ).run(id);
  }

  insertLog(log: {
    ruleId: number | null;
    code: string;
    name: string;
    ruleType: string;
    severity: string;
    title: string;
    message: string;
    triggerValue: number | null;
  }): AlertLogRow {
    const stmt = getDb().prepare(
      "INSERT INTO alert_logs (rule_id, code, name, rule_type, severity, title, message, trigger_value, trigger_time) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))"
    );
    const result = stmt.run(log.ruleId, log.code, log.name, log.ruleType, log.severity, log.title, log.message, log.triggerValue);
    return getDb().prepare('SELECT * FROM alert_logs WHERE id = ?').get(Number(result.lastInsertRowid)) as unknown as AlertLogRow;
  }

  getLogs(limit: number = 100, code?: string, unreadOnly: boolean = false): AlertLogRow[] {
    let sql = 'SELECT * FROM alert_logs';
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (code) { conditions.push('code = ?'); params.push(code); }
    if (unreadOnly) { conditions.push('is_read = 0'); }
    if (conditions.length > 0) sql += ' WHERE ' + conditions.join(' AND ');
    sql += ' ORDER BY trigger_time DESC LIMIT ?';
    params.push(limit);
    return getDb().prepare(sql).all(...params) as unknown as AlertLogRow[];
  }

  markRead(id: number): void {
    getDb().prepare('UPDATE alert_logs SET is_read = 1 WHERE id = ?').run(id);
  }

  markAllRead(): void {
    getDb().prepare('UPDATE alert_logs SET is_read = 1 WHERE is_read = 0').run();
  }

  getUnreadCount(): number {
    const row = getDb().prepare('SELECT COUNT(*) as cnt FROM alert_logs WHERE is_read = 0').get() as unknown as { cnt: number };
    return row.cnt;
  }
}

export const alertDAO = new AlertDAO();
