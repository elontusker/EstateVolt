import { openSnapshotStore } from './snapshot.mjs';
import { resolve } from 'node:path';

export function estateVoltDatabase() {
  let store;
  function install(server) {
    server.middlewares.use('/api/estatevolt/state', async (req, res) => {
      res.setHeader('Content-Type', 'application/json');
      const respond = (status, data) => {
        res.statusCode = status;
        res.end(JSON.stringify(data));
      };
      try {
        store ??= openSnapshotStore(process.env.ESTATEVOLT_DB_PATH || resolve('data/estatevolt.sqlite3'));
        if (req.method === 'GET') return respond(200, store.read() || { revision: 0, data: null });
        if (req.method !== 'PUT') return respond(405, { error: 'Method not allowed' });
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 64 * 1024 * 1024) return respond(413, { error: 'Database update too large' });
          chunks.push(chunk);
        }
        let input;
        try { input = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return respond(400, { error: 'Invalid JSON' }); }
        const keys = ['buildings', 'flats', 'statements', 'buildingExpenses', 'maintenanceRequests'];
        if (!input || !Number.isSafeInteger(input.revision) || input.revision < 0 ||
            !input.data || !keys.every(key => Array.isArray(input.data[key]))) {
          return respond(400, { error: 'Invalid application data' });
        }
        const revision = store.write(input.data, input.revision);
        if (revision === null) return respond(409, { error: 'Data changed in another session' });
        return respond(200, { revision });
      } catch (error) {
        console.error('EstateVolt database operation failed', error);
        if (!res.headersSent) respond(500, { error: 'Database operation failed' });
      }
    });
    server.httpServer?.once('close', () => { store?.close(); store = undefined; });
  }
  return { name: 'estatevolt-database', configureServer: install, configurePreviewServer: install };
}
