const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const iconv = require('iconv-lite');
const initSqlJs = require('sql.js');

let db = null;
const DB_PATH = path.join(__dirname, 'stock-monitor.db');

async function initDb() {
  const SQL = await initSqlJs();
  db = new SQL.Database(fs.existsSync(DB_PATH) ? fs.readFileSync(DB_PATH) : undefined);
  const m = db;
  m.run("CREATE TABLE IF NOT EXISTS stocks (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, market TEXT NOT NULL, name TEXT NOT NULL, group_name TEXT DEFAULT '默认', sort_order INTEGER DEFAULT 0, is_active INTEGER DEFAULT 1)");
  m.run("CREATE TABLE IF NOT EXISTS kline_cache (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, period TEXT NOT NULL, trade_date TEXT NOT NULL, trade_time TEXT, open REAL NOT NULL, high REAL NOT NULL, low REAL NOT NULL, close REAL NOT NULL, volume REAL NOT NULL, amount REAL NOT NULL, turnover REAL, UNIQUE(code, period, trade_date, trade_time))");
  m.run("CREATE TABLE IF NOT EXISTS alert_rules (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, code TEXT, rule_type TEXT NOT NULL, rule_config TEXT NOT NULL, severity TEXT DEFAULT 'INFO', is_enabled INTEGER DEFAULT 1, cooldown_sec INTEGER DEFAULT 300)");
  m.run("CREATE TABLE IF NOT EXISTS alert_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, rule_id INTEGER, code TEXT NOT NULL, name TEXT NOT NULL, rule_type TEXT NOT NULL, severity TEXT NOT NULL, title TEXT NOT NULL, message TEXT NOT NULL, trigger_value REAL, trigger_time TEXT NOT NULL, is_read INTEGER DEFAULT 0)");
  m.run("CREATE TABLE IF NOT EXISTS signal_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, period TEXT NOT NULL, signal_type TEXT NOT NULL, signal_name TEXT NOT NULL, direction TEXT NOT NULL, strength INTEGER DEFAULT 50, detail TEXT, kline_date TEXT NOT NULL, UNIQUE(code, period, signal_type, kline_date))");
  m.run("CREATE TABLE IF NOT EXISTS capital_flow (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, trade_date TEXT NOT NULL, main_net_inflow REAL, super_large_net REAL, large_net REAL, medium_net REAL, small_net REAL, north_net_inflow REAL, inflow_ratio REAL, UNIQUE(code, trade_date))");
  console.log('DB migration done');
}

async function gbkGet(url, opts) {
  opts = opts || {};
  opts.responseType = 'arraybuffer';
  opts.timeout = opts.timeout || 5000;
  const resp = await axios.get(url, opts);
  return iconv.decode(Buffer.from(resp.data), 'gbk');
}

function saveDb() { if (db) fs.writeFileSync(DB_PATH, Buffer.from(db.export())); }

function queryAll(sql, params) {
  if (!db) return [];
  try { const stmt = db.prepare(sql); if (params) stmt.bind(params); const r = []; while (stmt.step()) r.push(stmt.getAsObject()); stmt.reset(); return r; } catch (e) { return []; }
}
function queryOne(sql, params) { return queryAll(sql, params)[0]; }
function runSql(sql, params) { if (!db) return; try { db.run(sql, params || []); saveDb(); } catch (e) {} }

function parseSinaQuote(text, code) {
  const prefix = code.startsWith('6') ? 'sh' : 'sz';
  const re = new RegExp('hq_str_' + prefix + code + '="([^"]*)"');
  const m = text.match(re);
  if (!m) return null;
  const f = m[1].split(',');
  if (f.length < 30) return null;
  const price = parseFloat(f[3]) || 0, preClose = parseFloat(f[2]) || 0;
  return { code, name: f[0] || code, price, open: parseFloat(f[1])||0, high: parseFloat(f[4])||0, low: parseFloat(f[5])||0, preClose, change: price-preClose, changePct: preClose ? (price-preClose)/preClose*100 : 0, volume: parseFloat(f[8])||0, amount: parseFloat(f[9])||0, turnover: parseFloat(f[38])||0, volumeRatio: parseFloat(f[10])||0, amplitude: parseFloat(f[43])||0, tradeStatus: 'TRADING', timestamp: Date.now() };
}

function calcEMA(data, period) {
  const k = 2 / (period + 1), r = [data[0]];
  for (let i = 1; i < data.length; i++) r.push(data[i] * k + r[i-1] * (1 - k));
  return r;
}

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'dist', 'renderer')));

app.get('/api/stock/list', function(req, res) { res.json(queryAll('SELECT * FROM stocks ORDER BY sort_order ASC, id ASC')); });

app.post('/api/stock/add', async function(req, res) {
  var code = req.body.code, market = req.body.market, name = req.body.name || code;
  var ex = queryOne('SELECT * FROM stocks WHERE code = ?', [code]);
  if (ex) return res.json(ex);
  runSql('INSERT INTO stocks (code, market, name) VALUES (?, ?, ?) ON CONFLICT(code) DO UPDATE SET name = excluded.name', [code, market, name]);
  res.json(queryOne('SELECT * FROM stocks WHERE code = ?', [code]));
});

app.post('/api/stock/remove', function(req, res) { runSql('DELETE FROM stocks WHERE code = ?', [req.body.code]); res.json({ success: true }); });

app.get('/api/stock/search', async function(req, res) {
  try {
    var kw = req.query.keyword || '';
    var text = await gbkGet('https://suggest3.sinajs.cn/suggest/type=11&key=' + encodeURIComponent(kw));
    var results = [];
    var seen = new Set();
    var parts = text.split(',');
    var re = /([a-z]{2})(\d{6})/g;
    var m;
    while ((m = re.exec(text)) !== null) {
      var code = m[2], prefix = m[1];
      if (seen.has(code)) continue;
      seen.add(code);
      var name = '';
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].indexOf(prefix + code) !== -1 || parts[i] === code) {
          for (var j = i + 1; j < Math.min(i + 8, parts.length); j++) {
            var f = parts[j];
            if (f && isNaN(Number(f)) && !/^[a-z]{2}\d{6}$/.test(f) && f.length >= 2 && !/^\d+$/.test(f)) {
              name = f;
              break;
            }
          }
          if (name) break;
        }
      }
      if (name) results.push({ code: code, name: name, market: prefix });
    }
    res.json(results.slice(0, 20));
  } catch (e) { res.json([]); }
});

app.get('/api/market/quote', async function(req, res) {
  try {
    var code = req.query.code, prefix = code.startsWith('6') ? 'sh' : 'sz';
    var text = await gbkGet('https://hq.sinajs.cn/list=' + prefix + code, { headers: { Referer: 'https://finance.sina.com.cn' } });
    res.json(parseSinaQuote(text, code));
  } catch (e) { res.json(null); }
});

app.post('/api/market/quotes', async function(req, res) {
  try {
    var codes = req.body.codes || [];
    if (!codes.length) return res.json([]);
    var symbols = codes.map(function(c) { return (c.startsWith('6') ? 'sh' : 'sz') + c; }).join(',');
    var text = await gbkGet('https://hq.sinajs.cn/list=' + symbols, { headers: { Referer: 'https://finance.sina.com.cn' } });
    res.json(codes.map(function(c) { return parseSinaQuote(text, c); }).filter(Boolean));
  } catch (e) { res.json([]); }
});

app.get('/api/market/kline', async function(req, res) {
  try {
    var code = req.query.code, period = req.query.period, lim = parseInt(req.query.limit) || 200;
    var cached = queryAll('SELECT * FROM kline_cache WHERE code = ? AND period = ? ORDER BY trade_date DESC, trade_time DESC LIMIT ?', [code, period || 'day', lim]);
    if (cached.length >= lim) return res.json(cached.reverse());
    var market = code.startsWith('6') ? 'sh' : 'sz';
    var resp = await axios.get('https://quotes.sina.cn/cn/api/jsonp_v2.php/data/CN_MarketDataService.getKLineData', { params: { symbol: market + code, scale: 240, ma: 'no', datalen: lim }, timeout: 5000 });
    var raw = resp.data;
    raw = raw.replace(/^[^(]*\(/, '').replace(/\);?\s*$/, '');
    var data = JSON.parse(raw);
    if (!Array.isArray(data)) return res.json([]);
    var klines = data.map(function(d) { return { code: code, period: period || 'day', date: d.day, open: parseFloat(d.open) || 0, high: parseFloat(d.high) || 0, low: parseFloat(d.low) || 0, close: parseFloat(d.close) || 0, volume: parseFloat(d.volume) || 0, amount: parseFloat(d.amount || '0') || 0 }; });
    for (var _i = 0, _a = klines; _i < _a.length; _i++) { var k = _a[_i]; runSql('INSERT OR REPLACE INTO kline_cache (code, period, trade_date, trade_time, open, high, low, close, volume, amount) VALUES (?,?,?,NULL,?,?,?,?,?,?)', [k.code, k.period, k.date, k.open, k.high, k.low, k.close, k.volume, k.amount]); }
    res.json(klines);
  } catch (e) { res.json([]); }
});

app.get('/api/alert/rules', function(req, res) { res.json(queryAll('SELECT * FROM alert_rules ORDER BY id DESC')); });

app.post('/api/alert/ruleCreate', function(req, res) {
  var a = req.body;
  runSql('INSERT INTO alert_rules (name, code, rule_type, rule_config, severity, cooldown_sec) VALUES (?,?,?,?,?,?)', [a.name, a.code || null, a.ruleType, JSON.stringify(a.ruleConfig || {}), a.severity || 'INFO', a.cooldownSec || 300]);
  res.json(queryOne('SELECT * FROM alert_rules ORDER BY id DESC LIMIT 1'));
});

app.post('/api/alert/ruleDelete', function(req, res) { runSql('DELETE FROM alert_rules WHERE id = ?', [req.body.id]); res.json({ success: true }); });

app.post('/api/alert/ruleUpdate', function(req, res) {
  var id = req.body.id, updates = req.body.updates;
  if (updates.ruleConfig && typeof updates.ruleConfig === 'object') { updates.rule_config = JSON.stringify(updates.ruleConfig); delete updates.ruleConfig; }
  var fields = [], values = [];
  for (var k in updates) { fields.push(k + ' = ?'); values.push(updates[k]); }
  if (fields.length) { values.push(id); runSql('UPDATE alert_rules SET ' + fields.join(', ') + ' WHERE id = ?', values); }
  res.json({ success: true });
});

app.get('/api/alert/logs', function(req, res) {
  var limit = req.query.limit, code = req.query.code, unreadOnly = req.query.unreadOnly;
  var sql = 'SELECT * FROM alert_logs', conds = [], params = [];
  if (code) { conds.push('code = ?'); params.push(code); }
  if (unreadOnly === 'true') conds.push('is_read = 0');
  if (conds.length) sql += ' WHERE ' + conds.join(' AND ');
  sql += ' ORDER BY trigger_time DESC LIMIT ?'; params.push(parseInt(limit) || 100);
  res.json(queryAll(sql, params));
});

app.post('/api/alert/markRead', function(req, res) { runSql('UPDATE alert_logs SET is_read = 1 WHERE id = ?', [req.body.id]); res.json({ success: true }); });

app.post('/api/indicator/calculate', function(req, res) {
  var closes = req.body.closes, type = req.body.type, period = req.body.period;
  if (type === 'MACD' && closes && closes.length >= 26) {
    var ef = calcEMA(closes, 12), es = calcEMA(closes, 26), dif = ef.map(function(v, i) { return v - es[i]; }), dea = calcEMA(dif, 9), bar = dif.map(function(v, i) { return 2 * (v - dea[i]); }), last = dif.length - 1;
    return res.json({ dif: dif, dea: dea, macdBar: bar, isGoldenCross: last > 0 && dif[last - 1] <= dea[last - 1] && dif[last] > dea[last], isDeathCross: last > 0 && dif[last - 1] >= dea[last - 1] && dif[last] < dea[last] });
  }
  if (type === 'RSI' && closes) { var p = period || 14, rsi = []; for (var i = 0; i < closes.length; i++) { if (i < p) { rsi.push(50); continue; } var g = 0, l = 0; for (var j = i - p + 1; j <= i; j++) { var d = closes[j] - closes[j - 1]; if (d > 0) g += d; else l += Math.abs(d); } rsi.push(l === 0 ? 100 : 100 - 100 / (1 + (g / p) / (l / p))); } return res.json(rsi); }
  if (type === 'MA' && closes) { var p2 = period || 20, ma = []; for (var i2 = 0; i2 < closes.length; i2++) { if (i2 < p2 - 1) { ma.push(null); continue; } var s = 0; for (var j2 = i2 - p2 + 1; j2 <= i2; j2++) s += closes[j2]; ma.push(s / p2); } return res.json(ma); }
  res.json(null);
});

app.get('/api/indicator/signals', function(req, res) {
  var code = req.query.code, period = req.query.period, limit = req.query.limit;
  if (code && period) res.json(queryAll('SELECT * FROM signal_logs WHERE code = ? AND period = ? ORDER BY kline_date DESC LIMIT ?', [code, period, parseInt(limit) || 50]));
  else res.json(queryAll('SELECT * FROM signal_logs ORDER BY kline_date DESC LIMIT ?', [parseInt(limit) || 20]));
});

app.get('/api/capital/flow', async function(req, res) {
  try {
    var code = req.query.code, mk = (code.startsWith('6') ? '1.' : '0.') + code;
    var resp = await axios.get('https://push2.eastmoney.com/api/qt/stock/fflow/kline', { params: { lmt: 30, klt: '1', secid: mk, fields2: 'f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61,f62,f63,f64,f65' }, timeout: 5000 });
    var d = resp.data ? resp.data.data : null;
    if (!d || !d.klines) return res.json({ history: [], summary: { totalMainInflow: 0, totalSuperLarge: 0, totalLarge: 0, avgInflowRatio: 0 } });
    var history = d.klines.map(function(line) { var p = line.split(','); return { date: p[0], mainNetInflow: parseFloat(p[1]) || 0, superLargeNet: parseFloat(p[5]) || 0, largeNet: parseFloat(p[6]) || 0, mediumNet: parseFloat(p[7]) || 0, smallNet: parseFloat(p[8]) || 0 }; }).reverse();
    var recent = history.slice(-5);
    res.json({ history: history, summary: { totalMainInflow: recent.reduce(function(s, r) { return s + r.mainNetInflow; }, 0), totalSuperLarge: recent.reduce(function(s, r) { return s + r.superLargeNet; }, 0), totalLarge: recent.reduce(function(s, r) { return s + r.largeNet; }, 0), avgInflowRatio: 0 } });
  } catch (e) { res.json({ history: [], summary: { totalMainInflow: 0, totalSuperLarge: 0, totalLarge: 0, avgInflowRatio: 0 } }); }
});

function calcMA(data, period) {
  const result = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) { result.push(null); continue; }
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += data[j];
    result.push(sum / period);
  }
  return result;
}

function calcKDJ(highs, lows, closes, n) {
  n = n || 9;
  const k = [], d = [], j = [];
  for (let i = 0; i < closes.length; i++) {
    if (i < n - 1) { k.push(50); d.push(50); j.push(50); continue; }
    let h = -Infinity, l = Infinity;
    for (let x = i - n + 1; x <= i; x++) { h = Math.max(h, highs[x]); l = Math.min(l, lows[x]); }
    const rsv = h === l ? 50 : ((closes[i] - l) / (h - l)) * 100;
    const prevK = k.length > 0 ? k[k.length - 1] : 50;
    const prevD = d.length > 0 ? d[d.length - 1] : 50;
    k.push((2 / 3) * prevK + (1 / 3) * rsv);
    d.push((2 / 3) * prevD + (1 / 3) * k[k.length - 1]);
    j.push(3 * k[k.length - 1] - 2 * d[d.length - 1]);
  }
  const last = closes.length - 1;
  return { k, d, j, isOverbought: j[last] > 100 && k[last] > 80 && d[last] > 80, isOversold: j[last] < 0 && k[last] < 20 && d[last] < 20 };
}

function calcBollinger(closes, period, multiplier) {
  period = period || 20; multiplier = multiplier || 2;
  const ma = [], upper = [], lower = [];
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) { ma.push(null); upper.push(null); lower.push(null); continue; }
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += closes[j];
    const mean = sum / period;
    let sqSum = 0;
    for (let j = i - period + 1; j <= i; j++) sqSum += (closes[j] - mean) * (closes[j] - mean);
    const std = Math.sqrt(sqSum / period);
    ma.push(mean);
    upper.push(mean + multiplier * std);
    lower.push(mean - multiplier * std);
  }
  const last = closes.length - 1;
  return { ma, upper, lower, isUpperTouch: closes[last] >= upper[last], isLowerTouch: closes[last] <= lower[last] };
}

function calcVolumeMA(volumes, period) {
  period = period || 5;
  if (volumes.length < period) return 0;
  let sum = 0;
  for (let i = volumes.length - period; i < volumes.length; i++) sum += volumes[i];
  return sum / period;
}

function calcMACD(closes, fast, slow, signal) {
  fast = fast || 12; slow = slow || 26; signal = signal || 9;
  if (closes.length < slow + signal) return { dif: [], dea: [], macdBar: [], isGoldenCross: false, isDeathCross: false };
  const emaFast = calcEMA(closes, fast), emaSlow = calcEMA(closes, slow);
  const dif = emaFast.map(function(v, i) { return v - emaSlow[i]; });
  const dea = calcEMA(dif, signal);
  const macdBar = dif.map(function(v, i) { return 2 * (v - dea[i]); });
  const last = dif.length - 1;
  return { dif: dif, dea: dea, macdBar: macdBar, isGoldenCross: last > 0 && dif[last - 1] <= dea[last - 1] && dif[last] > dea[last], isDeathCross: last > 0 && dif[last - 1] >= dea[last - 1] && dif[last] < dea[last] };
}

function calcRSI(closes, period) {
  period = period || 14;
  const rsi = [];
  for (let i = 0; i < closes.length; i++) {
    if (i < period) { rsi.push(50); continue; }
    let avgGain = 0, avgLoss = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = closes[j] - closes[j - 1];
      if (diff > 0) avgGain += diff; else avgLoss += Math.abs(diff);
    }
    avgGain /= period; avgLoss /= period;
    rsi.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss));
  }
  return rsi;
}

function findCluster(values, mode) {
  const sorted = values.slice().sort(function(a, b) { return mode === 'max' ? b - a : a - b; });
  for (let vi = 0; vi < sorted.length; vi++) {
    let nearCount = 0;
    for (let vj = 0; vj < values.length; vj++) {
      if (Math.abs(values[vj] - sorted[vi]) / sorted[vi] < 0.005) nearCount++;
    }
    if (nearCount >= 2) return sorted[vi];
  }
  return null;
}

function calcSupportResistance(highs, lows, currentPrice) {
  const lookback = 20;
  const recentHighs = highs.slice(-lookback), recentLows = lows.slice(-lookback);
  const resistance = findCluster(recentHighs, 'max');
  const support = findCluster(recentLows, 'min');
  return {
    support: support != null ? support : Math.min.apply(null, recentLows),
    resistance: resistance != null ? resistance : Math.max.apply(null, recentHighs),
    supportDistancePct: support ? ((currentPrice - support) / currentPrice) * 100 : 0,
    resistanceDistancePct: resistance ? ((resistance - currentPrice) / currentPrice) * 100 : 0,
    currentPrice: currentPrice,
  };
}

function calcAllIndicators(closes, highs, lows, volumes) {
  const rsi = calcRSI(closes);
  const latestRsi = rsi.length > 0 ? rsi[rsi.length - 1] : 50;
  return {
    macd: calcMACD(closes),
    kdj: calcKDJ(highs, lows, closes),
    rsi: { values: rsi, isOverbought: latestRsi > 70, isOversold: latestRsi < 30, latest: latestRsi },
    bollinger: calcBollinger(closes),
    ma5: calcMA(closes, 5), ma10: calcMA(closes, 10), ma20: calcMA(closes, 20), ma60: calcMA(closes, 60),
    volumeMa: calcVolumeMA(volumes, 5),
  };
}

function calcTrends(closes, ma5, ma10, ma20, ma60) {
  function singleTrend(rc, ma, period) {
    const len = rc.length;
    if (len < period + 3) return { direction: 'FLAT', strength: 0, detail: '数据不足' };
    const recent = rc.slice(-period);
    const changePct = recent[0] > 0 ? ((recent[recent.length - 1] - recent[0]) / recent[0]) * 100 : 0;
    const maRecent = ma.slice(-period).filter(function(v) { return v != null; });
    const maUp = maRecent.length >= 2 && maRecent[maRecent.length - 1] > maRecent[0];
    if (changePct > 2 && maUp) return { direction: 'UP', strength: Math.min(100, Math.round(changePct * 10)), detail: '近' + period + '日上涨' + changePct.toFixed(1) + '%' };
    else if (changePct > 0.5) return { direction: 'UP', strength: Math.round(changePct * 8), detail: '近' + period + '日小幅上涨' + changePct.toFixed(1) + '%' };
    else if (changePct < -2 && !maUp) return { direction: 'DOWN', strength: Math.min(100, Math.round(Math.abs(changePct) * 10)), detail: '近' + period + '日下跌' + Math.abs(changePct).toFixed(1) + '%' };
    else if (changePct < -0.5) return { direction: 'DOWN', strength: Math.round(Math.abs(changePct) * 8), detail: '近' + period + '日小幅下跌' + Math.abs(changePct).toFixed(1) + '%' };
    else return { direction: 'FLAT', strength: Math.round(50 - Math.abs(changePct) * 5), detail: '近' + period + '日横盘整理' };
  }
  return {
    shortTerm: singleTrend(closes, ma5, 5),
    mediumTerm: singleTrend(closes, ma20, 20),
    longTerm: singleTrend(closes, ma60, 60),
  };
}

function buildKeySignals(ind, closes, volumes) {
  const last = closes.length - 1;
  const difLast = ind.macd.dif[last], deaLast = ind.macd.dea[last];
  let macdSignal, macdDetail;
  if (ind.macd.isGoldenCross) { macdSignal = '金叉'; macdDetail = 'DIF上穿DEA，看涨信号'; }
  else if (ind.macd.isDeathCross) { macdSignal = '死叉'; macdDetail = 'DIF下穿DEA，看跌信号'; }
  else if (difLast > deaLast) { macdSignal = '多头'; macdDetail = 'DIF在DEA上方运行'; }
  else { macdSignal = '空头'; macdDetail = 'DIF在DEA下方运行'; }

  const jLast = ind.kdj.j[last];
  let kdjStatus, kdjDetail;
  if (ind.kdj.isOverbought) { kdjStatus = '超买'; kdjDetail = 'J值' + jLast.toFixed(1) + '处于高位'; }
  else if (ind.kdj.isOversold) { kdjStatus = '超卖'; kdjDetail = 'J值' + jLast.toFixed(1) + '处于低位'; }
  else if (jLast > 50) { kdjStatus = '偏强'; kdjDetail = 'J值' + jLast.toFixed(1) + '偏强区域'; }
  else { kdjStatus = '偏弱'; kdjDetail = 'J值' + jLast.toFixed(1) + '偏弱区域'; }

  const rsiLatest = ind.rsi.latest;
  let rsiStatus, rsiDetail;
  if (ind.rsi.isOverbought) { rsiStatus = '超买'; rsiDetail = 'RSI(' + rsiLatest.toFixed(1) + ')超买，注意回调'; }
  else if (ind.rsi.isOversold) { rsiStatus = '超卖'; rsiDetail = 'RSI(' + rsiLatest.toFixed(1) + ')超卖，可能反弹'; }
  else if (rsiLatest > 50) { rsiStatus = '偏强'; rsiDetail = 'RSI(' + rsiLatest.toFixed(1) + ')偏强'; }
  else { rsiStatus = '偏弱'; rsiDetail = 'RSI(' + rsiLatest.toFixed(1) + ')偏弱'; }

  const lastVol = volumes[last] || 0;
  const prevUp = last > 0 && closes[last] > closes[last - 1];
  let volTrend, volDetail;
  if (lastVol > ind.volumeMa * 1.5 && prevUp) { volTrend = '放量上涨'; volDetail = '成交量显著放大配合上涨'; }
  else if (lastVol > ind.volumeMa * 1.5) { volTrend = '放量下跌'; volDetail = '成交量放大但价格走弱'; }
  else if (lastVol < ind.volumeMa * 0.5) { volTrend = '缩量'; volDetail = '成交量萎缩，交投清淡'; }
  else { volTrend = '正常'; volDetail = '成交量处于正常水平'; }

  const curPrice = closes[last] || 0;
  const uLast = ind.bollinger.upper[last], lLast = ind.bollinger.lower[last];
  let bollPos, bollDetail;
  if (ind.bollinger.isUpperTouch) { bollPos = '上轨附近'; bollDetail = '价格触及布林上轨，注意压力'; }
  else if (ind.bollinger.isLowerTouch) { bollPos = '下轨附近'; bollDetail = '价格触及布林下轨，注意支撑'; }
  else if (uLast != null && curPrice > uLast * 0.97) { bollPos = '上轨附近'; bollDetail = '价格接近布林上轨'; }
  else if (lLast != null && curPrice < lLast * 1.03) { bollPos = '下轨附近'; bollDetail = '价格接近布林下轨'; }
  else { bollPos = '中轨附近'; bollDetail = '价格在布林中轨附近运行'; }

  return {
    macd: { signal: macdSignal, detail: macdDetail },
    kdj: { status: kdjStatus, detail: kdjDetail },
    rsi: { status: rsiStatus, value: rsiLatest, detail: rsiDetail },
    volume: { trend: volTrend, detail: volDetail },
    bollinger: { position: bollPos, detail: bollDetail },
  };
}

function analyzeStock(code, klineData) {
  const closes = klineData.map(function(d) { return d.close; });
  const highs = klineData.map(function(d) { return d.high; });
  const lows = klineData.map(function(d) { return d.low; });
  const volumes = klineData.map(function(d) { return d.volume; });
  const indicators = calcAllIndicators(closes, highs, lows, volumes);
  const currentPrice = closes[closes.length - 1] || 0;
  const len = closes.length;

  let score = 0;

  // 1. Trend (25%)
  const last5 = indicators.ma5[len - 1], last10 = indicators.ma10[len - 1];
  const last20 = indicators.ma20[len - 1], last60 = indicators.ma60[len - 1];
  let trendScore = 0;
  if (last5 != null && last10 != null && last5 > last10) trendScore += 5;
  if (last10 != null && last20 != null && last10 > last20) trendScore += 5;
  if (last20 != null && last60 != null && last20 > last60) trendScore += 5;
  if (last20 != null && currentPrice > last20) trendScore += 5;
  let upDays = 0;
  for (let i = Math.max(0, len - 5); i < len; i++) {
    if (i > 0 && closes[i] > closes[i - 1]) upDays++;
  }
  if (upDays >= 4) trendScore += 5;
  else if (upDays >= 3) trendScore += 3;
  else if (upDays >= 2) trendScore += 1;
  score += Math.min(25, trendScore);

  // 2. MACD (20%)
  let macdScore = 0;
  const dif = indicators.macd.dif, dea = indicators.macd.dea;
  const macdBar = indicators.macd.macdBar;
  const difLast = dif[dif.length - 1], deaLast = dea[dea.length - 1];
  const barLast = macdBar[macdBar.length - 1], barPrev = macdBar[macdBar.length - 2];
  if (indicators.macd.isGoldenCross) macdScore += 20;
  else if (indicators.macd.isDeathCross) macdScore -= 10;
  if (difLast != null) {
    if (difLast > deaLast) macdScore += 5; else macdScore -= 5;
    if (difLast > 0) macdScore += 3;
  }
  if (barLast != null && barPrev != null && barLast > barPrev) macdScore += 4;
  score += Math.max(-20, Math.min(20, macdScore));

  // 3. KDJ (15%)
  let kdjScore = 0;
  const jLast = indicators.kdj.j[len - 1], kLast = indicators.kdj.k[len - 1], dLast = indicators.kdj.d[len - 1];
  if (indicators.kdj.isOversold) kdjScore += 15;
  else if (indicators.kdj.isOverbought) kdjScore -= 10;
  else if (jLast < 30 && kLast < 30) kdjScore += 10;
  else if (jLast > 80 && kLast > 80) kdjScore -= 5;
  else if (kLast > dLast && jLast < 70) kdjScore += 7;
  else if (kLast < dLast && jLast > 30) kdjScore -= 3;
  score += Math.max(-15, Math.min(15, kdjScore));

  // 4. RSI (15%)
  let rsiScore = 0;
  const rsiLatest = indicators.rsi.latest;
  if (rsiLatest < 30) rsiScore += 15;
  else if (rsiLatest < 40) rsiScore += 12;
  else if (rsiLatest < 50) rsiScore += 7;
  else if (rsiLatest < 60) rsiScore += 3;
  else if (rsiLatest > 80) rsiScore -= 12;
  else if (rsiLatest > 70) rsiScore -= 8;
  score += Math.max(-15, Math.min(15, rsiScore));

  // 5. Volume (10%)
  let volScore = 0;
  const lastVol = volumes[len - 1] || 0, prevClose = closes[len - 2] || currentPrice;
  if (lastVol > indicators.volumeMa * 1.5) {
    if (currentPrice > prevClose) volScore += 7; else volScore -= 3;
  } else if (lastVol > indicators.volumeMa) {
    if (currentPrice > prevClose) volScore += 5; else volScore -= 1;
  }
  if (lastVol > indicators.volumeMa * 0.3 && currentPrice > prevClose) volScore += 3;
  score += Math.max(-10, Math.min(10, volScore));

  // 6. Bollinger (10%)
  let bollScore = 0;
  const upperLast = indicators.bollinger.upper[len - 1], lowerLast = indicators.bollinger.lower[len - 1];
  if (indicators.bollinger.isLowerTouch) bollScore += 8;
  else if (lowerLast != null && currentPrice < lowerLast * 1.02) bollScore += 6;
  if (indicators.bollinger.isUpperTouch) bollScore -= 6;
  else if (upperLast != null && currentPrice > upperLast * 0.98) bollScore -= 3;
  if (upperLast != null && lowerLast != null) {
    const mid = (upperLast + lowerLast) / 2;
    if (currentPrice > mid && currentPrice < mid * 1.02) bollScore += 4;
  }
  score += Math.max(-10, Math.min(10, bollScore));

  // 7. Support/Resistance (5%)
  const sr = calcSupportResistance(highs, lows, currentPrice);
  let srScore = 0;
  if (sr.support > 0 && sr.supportDistancePct < 3) srScore += 5;
  else if (sr.support > 0 && sr.supportDistancePct < 8) srScore += 2;
  if (sr.resistance > 0 && sr.resistanceDistancePct < 2) srScore -= 3;
  score += Math.max(-5, Math.min(5, srScore));

  score = Math.max(0, Math.min(100, Math.round(score + 50)));

  let label;
  if (score >= 75) label = '强烈买入';
  else if (score >= 62) label = '买入';
  else if (score >= 52) label = '增持';
  else if (score >= 45) label = '中性';
  else if (score >= 35) label = '减持';
  else if (score >= 25) label = '卖出';
  else label = '强烈卖出';

  const parts = [];
  if (indicators.macd.isGoldenCross) parts.push('MACD金叉');
  else if (indicators.macd.isDeathCross) parts.push('MACD死叉');
  else if (difLast != null && difLast > deaLast) parts.push('MACD多头排列');
  else parts.push('MACD空头排列');
  if (indicators.kdj.isOversold) parts.push('KDJ超卖');
  else if (indicators.kdj.isOverbought) parts.push('KDJ超买');
  if (indicators.rsi.isOversold) parts.push('RSI超卖');
  else if (indicators.rsi.isOverbought) parts.push('RSI超买');
  const summary = parts.length > 0 ? parts.join('，') + '。' : '指标中性，建议观望。';
  const confidence = Math.min(100, 50 + Math.abs(score - 50));

  return {
    recommendation: { label: label, score: score, confidence: confidence, summary: summary },
    keySignals: buildKeySignals(indicators, closes, volumes),
    supportResistance: sr,
    trends: calcTrends(closes, indicators.ma5, indicators.ma10, indicators.ma20, indicators.ma60),
    score: score,
    timestamp: Date.now(),
  };
}

app.post('/api/indicator/calculateAll', function(req, res) {
  try {
    var b = req.body;
    res.json(calcAllIndicators(b.closes, b.highs, b.lows, b.volumes));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/analysis/full', function(req, res) {
  try {
    var b = req.body;
    res.json(analyzeStock(b.code, b.klineData));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.use(function(req, res) { res.sendFile(path.join(__dirname, 'dist', 'renderer', 'index.html')); });

var PORT = process.env.PORT || 3456;
initDb().then(function() { app.listen(PORT, function() { console.log('Server: http://localhost:' + PORT); }); });
