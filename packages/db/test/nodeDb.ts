import { DatabaseSync } from 'node:sqlite';
import type { Db, SqlValue } from '../src/driver';

/** node:sqlite behind the same interface the app gets from expo-sqlite. */
export function memoryDb(): Db {
  const raw = new DatabaseSync(':memory:');
  return {
    async execAsync(sql) { raw.exec(sql); },
    async runAsync(sql, params: SqlValue[] = []) {
      const r = raw.prepare(sql).run(...params);
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    async getAllAsync<T>(sql: string, params: SqlValue[] = []) { return raw.prepare(sql).all(...params) as T[]; },
    async getFirstAsync<T>(sql: string, params: SqlValue[] = []) { return (raw.prepare(sql).get(...params) as T | undefined) ?? null; },
  };
}
