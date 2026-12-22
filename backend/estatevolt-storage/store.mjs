import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

/**
 * Persistent storage for EstateVolt monthly statements.
 * Supply a database path on a persistent volume in deployed environments.
 */
export function openStatementStore(filename) {
  if (!filename) throw new Error('A database filename is required');
  if (filename !== ':memory:') mkdirSync(dirname(resolve(filename)), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`
    CREATE TABLE IF NOT EXISTS monthly_statements (
      flat_id TEXT NOT NULL,
      month TEXT NOT NULL,
      statement_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      PRIMARY KEY (flat_id, month)
    );
  `);
  const save = db.prepare(`
    INSERT INTO monthly_statements (flat_id, month, statement_json)
    VALUES (?, ?, ?)
    ON CONFLICT(flat_id, month) DO UPDATE SET
      statement_json = excluded.statement_json,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
  `);
  const find = db.prepare('SELECT statement_json FROM monthly_statements WHERE flat_id = ? AND month = ?');
  const all = db.prepare('SELECT statement_json FROM monthly_statements ORDER BY month DESC, flat_id');
  return {
    saveStatement(statement) {
      if (!statement || typeof statement.flatId !== 'string' || !statement.flatId.trim() ||
          typeof statement.month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(statement.month)) {
        throw new TypeError('A flatId and YYYY-MM month are required');
      }
      const json = JSON.stringify(statement);
      save.run(statement.flatId, statement.month, json);
      return JSON.parse(json);
    },
    getStatement(flatId, month) {
      const row = find.get(flatId, month);
      return row ? JSON.parse(row.statement_json) : null;
    },
    listStatements() {
      return all.all().map(row => JSON.parse(row.statement_json));
    },
    close() { db.close(); }
  };
}

