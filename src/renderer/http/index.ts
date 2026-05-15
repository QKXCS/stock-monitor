// @ts-nocheck
var API_BASE = "";
function get(p) { return fetch(API_BASE + p).then(function(r) { return r.json(); }); }
function post(p, b) { return fetch(API_BASE + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(function(r) { return r.json(); }); }

var api = {
  getStockList: function() { return get("/api/stock/list"); },
  addStock: function(c, m, n) { return post("/api/stock/add", { code: c, market: m, name: n }); },
  removeStock: function(c) { return post("/api/stock/remove", { code: c }); },
  searchStock: function(k) { return get("/api/stock/search?keyword=" + encodeURIComponent(k)); },
  updateGroup: function(c, g) { return post("/api/stock/updateGroup", { code: c, groupName: g }); },
  getQuote: function(c) { return get("/api/market/quote?code=" + c); },
  getQuotes: function(cs) { return post("/api/market/quotes", { codes: cs }); },
  getKline: function(p) { var q=new URLSearchParams(); for(var k in p){if(p[k]!==undefined)q.set(k,String(p[k]));} return get("/api/market/kline?"+q.toString()); },
  getCapitalFlow: function(c) { return get("/api/capital/flow?code=" + c); },
  getAlertRules: function() { return get("/api/alert/rules"); },
  createAlertRule: function(r) { return post("/api/alert/ruleCreate", r); },
  updateAlertRule: function(i, u) { return post("/api/alert/ruleUpdate", { id: i, updates: u }); },
  deleteAlertRule: function(i) { return post("/api/alert/ruleDelete", { id: i }); },
  getAlertLogs: function(p) { var q=new URLSearchParams(); if(p&&p.limit)q.set("limit",String(p.limit)); if(p&&p.code)q.set("code",String(p.code)); if(p&&p.unreadOnly)q.set("unreadOnly","true"); return get("/api/alert/logs?"+q.toString()); },
  markAlertRead: function(i) { return post("/api/alert/markRead", { id: i }); },
  calculateIndicator: function(p) { return post("/api/indicator/calculate", p); },
  calculateAllIndicators: function(p) { return post("/api/indicator/calculateAll", p); },
  getFullAnalysis: function(p) { return post("/api/analysis/full", p); },
  getSignalLogs: function(p) { var q=new URLSearchParams(); if(p&&p.code)q.set("code",String(p.code)); if(p&&p.period)q.set("period",String(p.period)); if(p&&p.limit)q.set("limit",String(p.limit)); return get("/api/indicator/signals?"+q.toString()); },
  getConfig: function() { return Promise.resolve(null); },
  setConfig: function() { return Promise.resolve({ success: true }); },
  getVersion: function() { return Promise.resolve("1.0.0"); },
  minimizeToTray: function() { return Promise.resolve(); },
  onQuoteUpdate: function() { return function() {}; },
  onAlertTriggered: function() { return function() {}; },
  onPlaySound: function() { return function() {}; },
};
if (typeof window !== "undefined") { window.stockApi = api; }
export { api as stockApi };
