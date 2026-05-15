import { ipcMain } from 'electron';
import { IndicatorEngine } from '../services/indicator-engine.service';
import { AnalysisEngine } from '../services/analysis-engine.service';
import type { KlineData } from '../../shared/types/market';

export function registerAnalysisHandlers(): void {
  ipcMain.handle('analysis:full', async (_event, params: {
    code: string;
    period: string;
    klineData: KlineData[];
  }) => {
    const closes = params.klineData.map((d: KlineData) => d.close);
    const highs = params.klineData.map((d: KlineData) => d.high);
    const lows = params.klineData.map((d: KlineData) => d.low);
    const volumes = params.klineData.map((d: KlineData) => d.volume);

    const indicators = IndicatorEngine.calcAll(closes, highs, lows, volumes);
    return AnalysisEngine.analyze(indicators, closes, highs, lows, volumes);
  });
}
