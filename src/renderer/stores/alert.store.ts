import { create } from 'zustand';

interface AlertLog {
  id: number;
  code: string;
  name: string;
  rule_type: string;
  severity: string;
  title: string;
  message: string;
  trigger_value: number | null;
  trigger_time: string;
  is_read: number;
}

interface AlertStore {
  logs: AlertLog[];
  unreadCount: number;
  loadLogs: (params?: { limit?: number; code?: string; unreadOnly?: boolean }) => Promise<void>;
  addLog: (log: AlertLog) => void;
  markRead: (id: number) => Promise<void>;
}

export const useAlertStore = create<AlertStore>((set, get) => ({
  logs: [],
  unreadCount: 0,

  loadLogs: async (params) => {
    const logs = await window.stockApi.getAlertLogs(params || { limit: 100 });
    const unread = logs.filter((l: AlertLog) => !l.is_read).length;
    set({ logs, unreadCount: unread });
  },

  addLog: (log) =>
    set((state) => ({
      logs: [log, ...state.logs].slice(0, 500),
      unreadCount: state.unreadCount + 1,
    })),

  markRead: async (id) => {
    await window.stockApi.markAlertRead(id);
    const logs = get().logs.map((l) => (l.id === id ? { ...l, is_read: 1 } : l));
    const unread = logs.filter((l) => !l.is_read).length;
    set({ logs, unreadCount: unread });
  },
}));
