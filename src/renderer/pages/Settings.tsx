import React, { useEffect, useState } from "react";
import { useUIStore } from "../stores/ui.store";

export default function Settings() {
  const { theme, soundEnabled, notificationEnabled, setTheme, setSoundEnabled, loadConfig } = useUIStore();
  const [alertRules, setAlertRules] = useState<any[]>([]);

  useEffect(() => { loadConfig(); loadRules(); }, []);

  const loadRules = async () => { const rules = await window.stockApi.getAlertRules(); setAlertRules(rules); };

  const handleAddRule = async () => {
    await window.stockApi.createAlertRule({ name: "涨跌幅告警", ruleType: "PRICE_CHANGE_PCT", ruleConfig: { threshold: 5, direction: "BOTH", withinMinutes: 5 }, severity: "WARNING" });
    loadRules();
  };

  const handleDeleteRule = async (id: number) => { await window.stockApi.deleteAlertRule(id); loadRules(); };

  return (
    <div className="h-full overflow-auto p-6 max-w-2xl mx-auto space-y-8">
      <section>
        <h3 className="text-lg font-bold mb-3">外观</h3>
        <div className="bg-card rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm">主题</span>
            <select value={theme} onChange={(e) => setTheme(e.target.value as "dark" | "light")} className="bg-muted border border-border rounded px-3 py-1.5 text-sm">
              <option value="dark">深色</option><option value="light">浅色</option>
            </select>
          </div>
        </div>
      </section>
      <section>
        <h3 className="text-lg font-bold mb-3">通知</h3>
        <div className="bg-card rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm">声音提醒</span>
            <button onClick={() => setSoundEnabled(!soundEnabled)} className={"w-10 h-5 rounded-full transition-colors " + (soundEnabled ? "bg-primary" : "bg-muted")}>
              <div className={"w-4 h-4 rounded-full bg-white transition-transform m-0.5 " + (soundEnabled ? "translate-x-5" : "")} />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm">桌面通知</span>
            <button className={"w-10 h-5 rounded-full transition-colors " + (notificationEnabled ? "bg-primary" : "bg-muted")}>
              <div className={"w-4 h-4 rounded-full bg-white transition-transform m-0.5 " + (notificationEnabled ? "translate-x-5" : "")} />
            </button>
          </div>
        </div>
      </section>
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold">告警规则</h3>
          <button onClick={handleAddRule} className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-sm hover:opacity-90">+ 添加规则</button>
        </div>
        <div className="bg-card rounded-lg divide-y divide-border">
          {alertRules.map((rule) => (
            <div key={rule.id} className="p-3 flex items-center justify-between">
              <div>
                <div className="text-sm font-medium">{rule.name}</div>
                <div className="text-xs text-muted-foreground">{rule.rule_type} · {rule.severity} · 冷却 {rule.cooldown_sec}s</div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => handleDeleteRule(rule.id)} className="p-1 text-muted-foreground hover:text-danger text-sm">删除</button>
              </div>
            </div>
          ))}
          {alertRules.length === 0 && <div className="p-3 text-sm text-muted-foreground text-center">暂无告警规则，点击添加创建第一条规则</div>}
        </div>
      </section>
    </div>
  );
}
