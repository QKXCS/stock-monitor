import axios from 'axios';
import { CapitalFlowData } from './adapter.interface';

export class EastmoneyAdapter {
  private readonly BASE = 'https://push2.eastmoney.com/api/qt/stock/fflow/kline';

  async fetchCapitalFlow(
    code: string,
    days: number = 20
  ): Promise<CapitalFlowData[]> {
    const marketCode = (code.startsWith('6') ? '1.' : '0.') + code;
    try {
      const resp = await axios.get(this.BASE, {
        params: {
          lmt: days,
          klt: '1',
          fields1: 'f1,f2,f3,f7',
          fields2: 'f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61,f62,f63,f64,f65',
          secid: marketCode,
        },
        timeout: 5000,
      });

      const data = resp.data?.data;
      if (!data?.klines) return [];

      return data.klines.map(function(line: string) {
        const parts = line.split(',');
        return {
          code: code,
          date: parts[0] || '',
          mainNetInflow: parseFloat(parts[1]) || 0,
          superLargeNet: parseFloat(parts[5]) || 0,
          largeNet: parseFloat(parts[6]) || 0,
          mediumNet: parseFloat(parts[7]) || 0,
          smallNet: parseFloat(parts[8]) || 0,
        };
      }).reverse();
    } catch {
      return [];
    }
  }

  async fetchNorthBound(): Promise<{
    date: string;
    netInflow: number;
    balance: number;
  } | null> {
    try {
      const resp = await axios.get(
        'https://push2.eastmoney.com/api/qt/kamt.kline/get',
        {
          params: {
            fields1: 'f1,f3,f5',
            fields2: 'f51,f52,f53',
            klt: '1',
            lmt: 1,
          },
          timeout: 5000,
        }
      );
      const data = resp.data?.data;
      if (!data?.klines?.length) return null;
      const parts = data.klines[0].split(',');
      return {
        date: parts[0] || '',
        netInflow: parseFloat(parts[1]) || 0,
        balance: parseFloat(parts[2]) || 0,
      };
    } catch {
      return null;
    }
  }
}

export const eastmoneyAdapter = new EastmoneyAdapter();
