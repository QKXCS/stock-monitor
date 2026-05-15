import { ipcMain } from 'electron';
import { alertDAO } from '../db/dao/alert.dao';
import { alertEngine } from '../services/alert-engine.service';

export function registerAlertHandlers(): void {
  ipcMain.handle('alert:ruleList', async () => {
    return alertDAO.getRules();
  });

  ipcMain.handle('alert:ruleCreate', async (_event, rule: {
    name: string;
    code?: string | null;
    ruleType: string;
    ruleConfig: Record<string, unknown>;
    severity?: string;
    cooldownSec?: number;
  }) => {
    const result = alertDAO.insertRule(
      rule.name,
      rule.code || null,
      rule.ruleType,
      JSON.stringify(rule.ruleConfig),
      rule.severity || 'INFO',
      rule.cooldownSec || 300,
    );
    alertEngine.refreshRules();
    return result;
  });

  ipcMain.handle('alert:ruleUpdate', async (_event, { id, updates }: { id: number; updates: Record<string, unknown> }) => {
    if (updates.ruleConfig && typeof updates.ruleConfig === 'object') {
      updates.rule_config = JSON.stringify(updates.ruleConfig);
      delete updates.ruleConfig;
    }
    alertDAO.updateRule(id, updates);
    alertEngine.refreshRules();
    return { success: true };
  });

  ipcMain.handle('alert:ruleDelete', async (_event, { id }: { id: number }) => {
    alertDAO.deleteRule(id);
    alertEngine.refreshRules();
    return { success: true };
  });

  ipcMain.handle('alert:logList', async (_event, params: {
    limit?: number;
    code?: string;
    unreadOnly?: boolean;
  }) => {
    return alertDAO.getLogs(params.limit || 100, params.code, params.unreadOnly || false);
  });

  ipcMain.handle('alert:markRead', async (_event, { id }: { id: number }) => {
    alertDAO.markRead(id);
    return { success: true };
  });
}
