import axios from 'axios';
import {
  IMarketDataAdapter, IRealtimeConnection,
  QuoteSnapshot, KlineData, CapitalFlowData
} from './adapter.interface';

export class SinaAdapter implements IMarketDataAdapter {
  private readonly BASE_URL = 'https://hq.sinajs.cn';

  async fetchQuoteSnapshot(codes: string[]): Promise<QuoteSnapshot[]> {
    const symbols = codes.map(function(c) {
      if (c.startsWith('6')) return 'sh' + c;
      if (c.startsWith('0') || c.startsWith('3')) return 'sz' + c;
      if (c.startsWith('8') || c.startsWith('4')) return 'bj' + c;
      return 'sh' + c;
    });

    const url = this.BASE_URL + '/list=' + symbols.join(',');
    const response = await axios.get(url, {
      headers: { 'Referer': 'https://finance.sina.com.cn' },
      timeout: 5000,
    });

    const results: QuoteSnapshot[] = [];
    const text = response.data as string;

    for (let i = 0; i < codes.length; i++) {
      const regex = new RegExp('hq_str_' + symbols[i] + '="([^"]*)"');
      const match = text.match(regex);
      if (!match) continue;
      const fields = match[1].split(',');
      if (fields.length < 30) continue;

      results.push({
        code: codes[i],
        name: fields[0] || codes[i],
        price: parseFloat(fields[3]) || 0,
        open: parseFloat(fields[1]) || 0,
        high: parseFloat(fields[4]) || 0,
        low: parseFloat(fields[5]) || 0,
        preClose: parseFloat(fields[2]) || 0,
        change: (parseFloat(fields[3]) || 0) - (parseFloat(fields[2]) || 0),
        changePct: ((parseFloat(fields[3]) - parseFloat(fields[2])) / parseFloat(fields[2]) * 100) || 0,
        volume: parseFloat(fields[8]) || 0,
        amount: parseFloat(fields[9]) || 0,
        turnover: parseFloat(fields[38]) || 0,
        volumeRatio: parseFloat(fields[10]) || 0,
        amplitude: parseFloat(fields[43]) || 0,
        bid1Price: parseFloat(fields[11]) || 0,
        bid1Volume: parseFloat(fields[12]) || 0,
        ask1Price: parseFloat(fields[21]) || 0,
        ask1Volume: parseFloat(fields[22]) || 0,
        totalMarketCap: parseFloat(fields[44]) || 0,
        circulatingCap: parseFloat(fields[45]) || 0,
        peRatio: parseFloat(fields[39]) || 0,
        pbRatio: parseFloat(fields[46]) || 0,
        tradeStatus: 'TRADING',
        timestamp: Date.now(),
      });
    }
    return results;
  }

  async fetchKline(params: {
    code: string;
    period: string;
    start?: string;
    end?: string;
    limit?: number;
  }): Promise<KlineData[]> {
    const market = params.code.startsWith('6') ? 'sh' : 'sz';
    const limit = params.limit || 200;

    const url = 'https://quotes.sina.cn/cn/api/jsonp_v2.php/data/CN_MarketDataService.getKLineData';
    const response = await axios.get(url, {
      params: {
        symbol: market + params.code,
        scale: 240,
        ma: 'no',
        datalen: limit,
      },
      timeout: 5000,
    });

    const rawData = this.extractJson(response.data);
    if (!Array.isArray(rawData)) return [];

    return rawData.map(function(item: Record<string, string>) {
      return {
        code: params.code,
        period: params.period,
        date: item.day || '',
        open: parseFloat(item.open) || 0,
        high: parseFloat(item.high) || 0,
        low: parseFloat(item.low) || 0,
        close: parseFloat(item.close) || 0,
        volume: parseFloat(item.volume) || 0,
        amount: parseFloat(item.amount || '0') || 0,
      };
    });
  }

  async fetchCapitalFlow(_code: string): Promise<CapitalFlowData[]> {
    return [];
  }

  async searchStocks(keyword: string): Promise<Array<{ code: string; name: string; market: string }>> {
    try {
      const url = 'https://suggest3.sinajs.cn/suggest/type=11&key=' + encodeURIComponent(keyword);
      const response = await axios.get(url, { timeout: 5000 });
      const text = response.data as string;
      const results: Array<{ code: string; name: string; market: string }> = [];
      const matches = text.matchAll(/([a-z]{2}\d{6}),([^,]+)/g);
      for (const m of matches) {
        const rawCode = m[1];
        const marketName = rawCode.startsWith('sh') ? 'sh' : rawCode.startsWith('sz') ? 'sz' : 'bj';
        const code = rawCode.substring(2);
        results.push({ code, name: m[2], market: marketName });
      }
      return results.slice(0, 20);
    } catch {
      return [];
    }
  }

  createRealtimeConnection(
    codes: string[],
    onQuote: (quote: QuoteSnapshot) => void
  ): IRealtimeConnection {
    const adapter = this;
    let timer: ReturnType<typeof setInterval> | null = null;
    let currentCodes = [...codes];

    const poll = async () => {
      if (currentCodes.length === 0) return;
      try {
        const quotes = await adapter.fetchQuoteSnapshot(currentCodes);
        for (const q of quotes) {
          onQuote(q);
        }
      } catch {
        // silent retry
      }
    };

    timer = setInterval(poll, 3000);
    poll();

    return {
      subscribe(newCodes: string[]): void {
        for (const c of newCodes) {
          if (!currentCodes.includes(c)) currentCodes.push(c);
        }
      },
      unsubscribe(removeCodes: string[]): void {
        currentCodes = currentCodes.filter(function(c) { return !removeCodes.includes(c); });
      },
      close(): void {
        if (timer) { clearInterval(timer); timer = null; }
      },
    };
  }

  private extractJson(raw: string): unknown {
    try {
      const cleaned = raw.replace(/^[^(]*\(/, '').replace(/\);?\s*$/, '');
      return JSON.parse(cleaned);
    } catch {
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }
  }
}
