import { ipcMain } from 'electron';
import { capitalFlowService } from '../services/capital-flow.service';

export function registerCapitalHandlers(): void {
  ipcMain.handle('market:getCapitalFlow', async (_event, { code }: { code: string }) => {
    const data = await capitalFlowService.fetchAndSave(code);
    const summary = capitalFlowService.getSummary(code);
    const north = await capitalFlowService.getNorthBoundStatus();
    return { history: data, summary, northBound: north };
  });
}
