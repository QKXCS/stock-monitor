import React, { useEffect } from "react";
import { useAlertStore } from "../stores/alert.store";
import { Bell, Check } from "lucide-react";

export default function AlertCenter() {
  const { logs, loadLogs, markRead } = useAlertStore();
  useEffect(() => { loadLogs({ limit: 100 }); }, []);
  const severityColors: Record<string, string> = {
    CRITICAL: "text-danger bg-danger/10",
    WARNING: "text-warning bg-warning/10",
    INFO: "text-primary bg-primary/10",
  };
  return (
    <div className="h-full flex flex-col p-4">
      <div className="flex items-center gap-2 mb-4"><Bell size={18} /><h2 className="text-lg font-bold">告警中心</h2></div>
      <div className="flex-1 overflow-auto space-y-2">
        {logs.map((log) => (
          <div key={log.id} className={"p-3 rounded-lg border border-border " + (log.is_read ? "bg-card opacity-60" : "bg-card")}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={"text-xs px-1.5 py-0.5 rounded " + (severityColors[log.severity] || "")}>{log.severity}</span>
                  <span className="font-medium text-sm truncate">{log.title}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">{log.message}</p>
                <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                  <span className="font-mono">{log.code}</span>
                  <span>{log.name}</span>
                  <span>{log.trigger_time}</span>
                  {log.trigger_value != null && <span>触发值: {log.trigger_value}</span>}
                </div>
              </div>
              {!log.is_read && <button onClick={() => markRead(log.id)} className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground shrink-0"><Check size={14} /></button>}
            </div>
          </div>
        ))}
        {logs.length === 0 && <div className="text-center py-12 text-muted-foreground">暂无告警记录</div>}
      </div>
    </div>
  );
}
