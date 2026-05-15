import { create } from 'zustand';

interface UIStore {
  theme: 'dark' | 'light';
  soundEnabled: boolean;
  notificationEnabled: boolean;
  setTheme: (t: 'dark' | 'light') => void;
  setSoundEnabled: (v: boolean) => void;
  loadConfig: () => Promise<void>;
}

export const useUIStore = create<UIStore>((set) => ({
  theme: 'dark',
  soundEnabled: true,
  notificationEnabled: true,

  setTheme: (theme) => set({ theme }),
  setSoundEnabled: (soundEnabled) => set({ soundEnabled }),

  loadConfig: async () => {
    try {
      const app = await window.stockApi.getConfig('app');
      const alert = await window.stockApi.getConfig('alert');
      set({
        theme: app?.theme || 'dark',
        soundEnabled: alert?.soundEnabled ?? true,
        notificationEnabled: alert?.notificationEnabled ?? true,
      });
    } catch {
      // use defaults
    }
  },
}));
