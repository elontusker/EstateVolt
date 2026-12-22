import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export function openSnapshotStore(filename) {
  if (filename !== ':memory:') mkdirSync(dirname(resolve(filename)), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`CREATE TABLE IF NOT EXISTS app_snapshot (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    revision INTEGER NOT NULL,
    data TEXT NOT NULL
  )`);
  const read = db.prepare('SELECT revision, data FROM app_snapshot WHERE id = 1');
  const insert = db.prepare('INSERT OR IGNORE INTO app_snapshot (id, revision, data) VALUES (1, 1, ?)');
  const update = db.prepare('UPDATE app_snapshot SET revision = revision + 1, data = ? WHERE id = 1 AND revision = ?');
  return {
    read() {
      const row = read.get();
      return row ? { revision: row.revision, data: JSON.parse(row.data) } : null;
    },
    write(data, revision) {
      const json = JSON.stringify(data);
      const result = revision === 0 ? insert.run(json) : update.run(json, revision);
      return result.changes ? revision + 1 : null;
    },
    close() { db.close(); }
  };
}
