import React, { useState } from 'react';
import Dashboard from './pages/Dashboard';
import StockDetail from './pages/StockDetail';
import AlertCenter from './pages/AlertCenter';
import Settings from './pages/Settings';
import { useMarketStore } from './stores/market.store';
import { useAlertStore } from './stores/alert.store';

type Page = 'dashboard' | 'detail' | 'alerts' | 'settings';

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const unreadCount = useAlertStore((s) => s.unreadCount);
  const connectionStatus = useMarketStore((s) => s.connectionStatus);

  const navigateTo = (p: Page, code?: string) => {
    setPage(p);
    if (code) setSelectedCode(code);
  };

  return (
    <div className="h-full flex flex-col bg-background">
      <header className="h-12 border-b border-border flex items-center px-4 shrink-0">
        <h1 className="text-lg font-bold text-primary mr-8">股票盯盘</h1>
        <nav className="flex gap-1">
          {([
            ['dashboard', '自选'],
            ['alerts', '告警' + (unreadCount > 0 ? ' (' + unreadCount + ')' : '')],
            ['settings', '设置'],
          ] as [Page, string][]).map(([p, label]) => (
            <button
              key={p}
              onClick={() => navigateTo(p)}
              className={
                'px-4 py-1.5 rounded text-sm transition-colors ' +
                (page === p
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-muted text-muted-foreground')
              }
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          <span className={'w-2 h-2 rounded-full ' + (connectionStatus === 'connected' ? 'bg-success' : 'bg-danger')} />
          {connectionStatus === 'connected' ? '已连接' : '未连接'}
        </div>
      </header>
      <main className="flex-1 overflow-hidden">
        {page === 'dashboard' && (
          <Dashboard onSelectStock={(code) => navigateTo('detail', code)} />
        )}
        {page === 'detail' && selectedCode && (
          <StockDetail code={selectedCode} onBack={() => navigateTo('dashboard')} />
        )}
        {page === 'alerts' && <AlertCenter />}
        {page === 'settings' && <Settings />}
      </main>
    </div>
  );
}
