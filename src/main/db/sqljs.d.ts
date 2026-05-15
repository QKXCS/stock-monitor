declare module 'sql.js' {
  export interface SqlJsStatic {
    Database: new (data?: ArrayLike<number> | Buffer | null) => Database;
  }

  export interface Database {
    run(sql: string, params?: unknown[] | Record<string, unknown>): void;
    exec(sql: string): QueryExecResult[];
    prepare(sql: string): Statement;
    close(): void;
    export(): Uint8Array;
    getRowsModified(): number;
  }

  export interface Statement {
    bind(params?: unknown[] | Record<string, unknown>): void;
    step(): boolean;
    getAsObject(): Record<string, SqlValue>;
    get(): SqlValue[];
    reset(): void;
    free(): void;
  }

  export interface QueryExecResult {
    columns: string[];
    values: SqlValue[][];
  }

  export type SqlValue = number | string | Uint8Array | null;

  export default function initSqlJs(config?: Record<string, unknown>): Promise<SqlJsStatic>;
}
