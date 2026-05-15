import initSqlJs, { Database as SqlJsDatabase, SqlJsStatic, Statement as SqlJsStatement, SqlValue } from 'sql.js';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';

let SQL: SqlJsStatic | null = null;
let db: SqlJsDatabase | null = null;
let dbPath: string;
let wrappedDb: WrappedDatabase | null = null;

function getDbPath(): string {
  return path.join(app.getPath('userData'), 'stock-monitor.db');
}

export async function initDb(): Promise<void> {
  SQL = await initSqlJs();
  dbPath = getDbPath();

  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }
  wrappedDb = new WrappedDatabase(db);
}

function saveDb(): void {
  if (db && dbPath) {
    const data = db.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  }
}

export function getDb(): WrappedDatabase {
  if (!wrappedDb) throw new Error('Database not initialized. Call initDb() first.');
  return wrappedDb;
}

export function closeDb(): void {
  if (db) {
    saveDb();
    db.close();
    db = null;
    wrappedDb = null;
  }
}

class WrappedStatement {
  constructor(private stmt: SqlJsStatement, private parentDb: WrappedDatabase) {}

  get(params?: unknown): Record<string, SqlValue> | undefined {
    if (Array.isArray(params)) {
      this.stmt.bind(params);
    } else if (params !== undefined && typeof params === 'object') {
      this.stmt.bind(params as Record<string, SqlValue>);
    }
    if (this.stmt.step()) {
      const row = this.stmt.getAsObject();
      this.stmt.reset();
      return row;
    }
    this.stmt.reset();
    return undefined;
  }

  all(...params: unknown[]): Record<string, SqlValue>[] {
    if (params.length > 0) {
      this.stmt.bind(params);
    }
    const results: Record<string, SqlValue>[] = [];
    while (this.stmt.step()) {
      results.push(this.stmt.getAsObject());
    }
    this.stmt.reset();
    return results;
  }

  run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint } {
    if (params.length > 0) {
      this.stmt.bind(params);
    }
    this.stmt.step();
    this.stmt.reset();
    this.saveDb();
    return {
      changes: 0,
      lastInsertRowid: 0,
    };
  }

  private saveDb(): void {
    if (db && dbPath) {
      const data = db.export();
      fs.writeFileSync(dbPath, Buffer.from(data));
    }
  }
}

export class WrappedDatabase {
  private rawDb: SqlJsDatabase;

  constructor(database: SqlJsDatabase) {
    this.rawDb = database;
  }

  prepare(sql: string): WrappedStatement {
    return new WrappedStatement(this.rawDb.prepare(sql), this);
  }

  exec(sql: string): void {
    const statements = sql.split(';').filter(function(s) { return s.trim().length > 0; });
    for (const stmt of statements) {
      this.rawDb.run(stmt + ';');
    }
  }

  run(sql: string, params?: unknown[]): void {
    if (params && params.length > 0) {
      this.rawDb.run(sql, params);
    } else {
      this.rawDb.run(sql);
    }
  }

  transaction<T>(fn: () => T): T {
    this.rawDb.run('BEGIN');
    try {
      const result = fn();
      this.rawDb.run('COMMIT');
      return result;
    } catch (e) {
      this.rawDb.run('ROLLBACK');
      throw e;
    }
  }

  close(): void {
    this.rawDb.close();
  }

  export(): Uint8Array {
    return this.rawDb.export();
  }
}
