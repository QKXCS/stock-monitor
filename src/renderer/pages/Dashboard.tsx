import React, { useEffect, useState } from 'react';
import { useStockStore } from '../stores/stock.store';
import { useMarketStore } from '../stores/market.store';
import { useMarketData } from '../hooks/useMarketData';
import { Search, Plus, Trash2, X } from 'lucide-react';

interface Props { onSelectStock: (code: string) => void; }

export default function Dashboard({ onSelectStock }: Props) {
  const { stocks, loading, loadStocks, addStock, removeStock } = useStockStore();
  const quotes = useMarketStore((s) => s.quotes);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [adding, setAdding] = useState(false);

  useMarketData();

  useEffect(() => { loadStocks(); }, []);

  const handleSearch = async () => {
    if (!search.trim()) return;
    const r = await window.stockApi.searchStock(search.trim());
    setResults(r);
  };

  const handleAdd = async (code: string, market: string, name: string) => {
    setAdding(true);
    await addStock(code, market, name);
    setSearch('');
    setResults([]);
    setAdding(false);
  };

  const handleRemove = async (code: string) => { await removeStock(code); };

  return (
    <div className="h-full flex flex-col p-4">
      <div className="relative flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-md">
          <input type="text" value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="搜索股票代码/名称..."
            className="w-full px-3 py-2 bg-card border border-border rounded-lg text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary" />
          <button onClick={handleSearch} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
            <Search size={16} />
          </button>
        {results.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-lg z-50 max-h-64 overflow-auto">
            {results.map((r) => (
              <div key={r.code} className="flex items-center justify-between px-3 py-2 hover:bg-muted/50 border-b border-border/50 last:border-0">
                <div>
                  <span className="font-mono text-sm">{r.code}</span>
                  <span className="ml-2 text-sm">{r.name}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{r.market.toUpperCase()}</span>
                </div>
                <button
                  onClick={() => handleAdd(r.code, r.market, r.name)}
                  disabled={adding}
                  className="flex items-center gap-1 px-2 py-1 text-xs bg-primary text-primary-foreground rounded hover:opacity-90 disabled:opacity-50"
                >
                  <Plus size={12} /> 添加
                </button>
              </div>
            ))}
          </div>
        )}
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-muted-foreground">
            <th className="text-left py-2 px-2">代码</th>
            <th className="text-left py-2 px-2">名称</th>
            <th className="text-right py-2 px-2">现价</th>
            <th className="text-right py-2 px-2">涨跌幅</th>
            <th className="text-right py-2 px-2">成交量</th>
            <th className="text-right py-2 px-2">开盘</th>
            <th className="text-right py-2 px-2">最高</th>
            <th className="text-right py-2 px-2">最低</th>
            <th className="text-center py-2 px-2">操作</th>
          </tr></thead>
          <tbody>
            {stocks.filter((s) => s.is_active).map((stock) => {
              const q = quotes[stock.code];
              const pct = q ? q.changePct : 0;
              const colorClass = pct > 0 ? 'price-up' : pct < 0 ? 'price-down' : 'price-flat';
              return (
                <tr key={stock.code}
                  className="border-b border-border/50 hover:bg-muted/50 cursor-pointer transition-colors"
                  onClick={() => onSelectStock(stock.code)}>
                  <td className="py-2 px-2 font-mono">{stock.code}</td>
                  <td className="py-2 px-2">{q ? q.name : stock.name}</td>
                  <td className={'py-2 px-2 text-right font-mono ' + colorClass}>
                    {q ? q.price.toFixed(2) : '--'}
                  </td>
                  <td className={'py-2 px-2 text-right font-mono ' + colorClass}>
                    {q ? (pct > 0 ? '+' : '') + pct.toFixed(2) + '%' : '--'}
                  </td>
                  <td className="py-2 px-2 text-right font-mono text-muted-foreground">
                    {q ? (q.volume / 10000).toFixed(1) + '万' : '--'}
                  </td>
                  <td className="py-2 px-2 text-right font-mono text-muted-foreground">{q ? q.open.toFixed(2) : '--'}</td>
                  <td className="py-2 px-2 text-right font-mono text-muted-foreground">{q ? q.high.toFixed(2) : '--'}</td>
                  <td className="py-2 px-2 text-right font-mono text-muted-foreground">{q ? q.low.toFixed(2) : '--'}</td>
                  <td className="py-2 px-2 text-center">
                    <button onClick={(e) => { e.stopPropagation(); handleRemove(stock.code); }}
                      className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-danger transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              );
            })}
            {stocks.filter((s) => s.is_active).length === 0 && (
              <tr><td colSpan={9} className="text-center py-12 text-muted-foreground">
                {loading ? '加载中...' : '暂无自选股，搜索股票代码添加'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}