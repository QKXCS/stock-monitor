import { WrappedDatabase } from '../connection';

export function runMigration(db: WrappedDatabase): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS stocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      market TEXT NOT NULL,
      name TEXT NOT NULL,
      group_name TEXT DEFAULT '默认',
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
    CREATE INDEX IF NOT EXISTS idx_stocks_code ON stocks(code);
    CREATE INDEX IF NOT EXISTS idx_stocks_active ON stocks(is_active);

    CREATE TABLE IF NOT EXISTS kline_cache (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL,
      period TEXT NOT NULL,
      trade_date TEXT NOT NULL,
      trade_time TEXT,
      open REAL NOT NULL,
      high REAL NOT NULL,
      low REAL NOT NULL,
      close REAL NOT NULL,
      volume REAL NOT NULL,
      amount REAL NOT NULL,
      turnover REAL,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      UNIQUE(code, period, trade_date, trade_time)
    );
    CREATE INDEX IF NOT EXISTS idx_kline_code_period ON kline_cache(code, period);
    CREATE INDEX IF NOT EXISTS idx_kline_date ON kline_cache(code, period, trade_date);

    CREATE TABLE IF NOT EXISTS quote_snapshots (
      code TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      price REAL,
      open REAL,
      high REAL,
      low REAL,
      pre_close REAL,
      change REAL,
      change_pct REAL,
      volume REAL,
      amount REAL,
      turnover REAL,
      volume_ratio REAL,
      amplitude REAL,
      bid1_price REAL,
      bid1_volume REAL,
      ask1_price REAL,
      ask1_volume REAL,
      total_market_cap REAL,
      circulating_cap REAL,
      pe_ratio REAL,
      pb_ratio REAL,
      trade_status TEXT DEFAULT 'UNKNOWN',
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS alert_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT,
      rule_type TEXT NOT NULL,
      rule_config TEXT NOT NULL,
      severity TEXT DEFAULT 'INFO',
      is_enabled INTEGER DEFAULT 1,
      cooldown_sec INTEGER DEFAULT 300,
      last_triggered TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
    CREATE INDEX IF NOT EXISTS idx_alert_rules_code ON alert_rules(code);
    CREATE INDEX IF NOT EXISTS idx_alert_rules_type ON alert_rules(rule_type);

    CREATE TABLE IF NOT EXISTS alert_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rule_id INTEGER,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      rule_type TEXT NOT NULL,
      severity TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      trigger_value REAL,
      trigger_time TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
    CREATE INDEX IF NOT EXISTS idx_alert_logs_time ON alert_logs(trigger_time DESC);
    CREATE INDEX IF NOT EXISTS idx_alert_logs_code ON alert_logs(code);
    CREATE INDEX IF NOT EXISTS idx_alert_logs_read ON alert_logs(is_read);

    CREATE TABLE IF NOT EXISTS signal_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL,
      period TEXT NOT NULL,
      signal_type TEXT NOT NULL,
      signal_name TEXT NOT NULL,
      direction TEXT NOT NULL,
      strength INTEGER DEFAULT 50,
      detail TEXT,
      kline_date TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      UNIQUE(code, period, signal_type, kline_date)
    );
    CREATE INDEX IF NOT EXISTS idx_signal_logs_code ON signal_logs(code);
    CREATE INDEX IF NOT EXISTS idx_signal_logs_date ON signal_logs(kline_date DESC);

    CREATE TABLE IF NOT EXISTS capital_flow (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL,
      trade_date TEXT NOT NULL,
      main_net_inflow REAL,
      super_large_net REAL,
      large_net REAL,
      medium_net REAL,
      small_net REAL,
      north_net_inflow REAL,
      inflow_ratio REAL,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      UNIQUE(code, trade_date)
    );
    CREATE INDEX IF NOT EXISTS idx_capital_flow_code ON capital_flow(code);
    CREATE INDEX IF NOT EXISTS idx_capital_flow_date ON capital_flow(trade_date);
  `);
  console.log('Database migration completed');
}
