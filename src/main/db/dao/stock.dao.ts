
import { getDb } from '../connection';
import { StockRow } from '../models/stock';

export class StockDAO {
  getAll(): StockRow[] {
    return getDb().prepare(
      'SELECT * FROM stocks ORDER BY sort_order ASC, id ASC'
    ).all() as unknown as StockRow[];
  }

  getActive(): StockRow[] {
    return getDb().prepare(
      'SELECT * FROM stocks WHERE is_active = 1 ORDER BY sort_order ASC'
    ).all() as unknown as StockRow[];
  }

  getByCode(code: string): StockRow | undefined {
    return getDb().prepare(
      'SELECT * FROM stocks WHERE code = ?'
    ).get(code) as unknown as StockRow | undefined;
  }

  insert(code: string, market: string, name: string): StockRow {
    const stmt = getDb().prepare(
      'INSERT INTO stocks (code, market, name) VALUES (?, ?, ?)'
    );
    const result = stmt.run(code, market, name);
    return this.getByCode(code)!;
  }

  remove(code: string): void {
    getDb().prepare('DELETE FROM stocks WHERE code = ?').run(code);
  }

  updateGroup(code: string, groupName: string): void {
    getDb().prepare(
      "UPDATE stocks SET group_name = ?, updated_at = datetime('now', 'localtime') WHERE code = ?"
    ).run(groupName, code);
  }

  updateActive(code: string, isActive: boolean): void {
    getDb().prepare(
      "UPDATE stocks SET is_active = ?, updated_at = datetime('now', 'localtime') WHERE code = ?"
    ).run(isActive ? 1 : 0, code);
  }
}

export const stockDAO = new StockDAO();
