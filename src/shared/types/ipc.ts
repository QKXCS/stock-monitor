export const IPC_CHANNELS = {
  STOCK_LIST: 'stock:list',
  STOCK_ADD: 'stock:add',
  STOCK_REMOVE: 'stock:remove',
  STOCK_SEARCH: 'stock:search',
  STOCK_UPDATE_GROUP: 'stock:updateGroup',

  MARKET_QUOTE: 'market:getQuote',
  MARKET_QUOTES: 'market:getQuotes',
  MARKET_KLINE: 'market:getKline',
  MARKET_CAPITAL: 'market:getCapitalFlow',

  ALERT_RULE_LIST: 'alert:ruleList',
  ALERT_RULE_CREATE: 'alert:ruleCreate',
  ALERT_RULE_UPDATE: 'alert:ruleUpdate',
  ALERT_RULE_DELETE: 'alert:ruleDelete',
  ALERT_LOG_LIST: 'alert:logList',
  ALERT_MARK_READ: 'alert:markRead',

  INDICATOR_CALC: 'indicator:calculate',
  INDICATOR_CALC_ALL: 'indicator:calculateAll',
  INDICATOR_SIGNALS: 'indicator:signals',

  ANALYSIS_FULL: 'analysis:full',

  CONFIG_GET: 'config:get',
  CONFIG_SET: 'config:set',

  APP_GET_VERSION: 'app:getVersion',
  APP_MINIMIZE: 'app:minimizeToTray',
} as const;

export const PUSH_CHANNELS = {
  QUOTE_UPDATED: 'push:quoteUpdated',
  QUOTES_BATCH: 'push:quotesBatch',
  ALERT_TRIGGERED: 'push:alertTriggered',
  SIGNAL_GENERATED: 'push:signalGenerated',
  CONNECTION_STATUS: 'push:connectionStatus',
} as const;
