# EstateVolt statement storage

This standalone module stores monthly statements in SQLite using Node's built-in
`node:sqlite` module. Tested with Node 24. It uses the app's flatId and month
as the statement key and preserves the statement JSON, including payment
and attachment fields.

## Local use

```js
import { openStatementStore } from './backend/estatevolt-storage/store.mjs';
const store = openStatementStore('./data/estatevolt.sqlite3');
const statements = store.listStatements();
// Save a complete statement object from the app's statement workflow.
// store.saveStatement(statement);
store.close();
```

Run the storage test with

```sh
node --test backend/estatevolt-storage/store.test.mjs
```

## Integration status

The existing React PropertyContext still uses its current persistence.
The server-side store is available for integration, but the browser cannot
import it directly. Connecting the app requires changes to its data flow and
a server entry point. Existing app files have been left untouched.
No existing browser data has been migrated. The database file is created
when the store is opened. Use a persistent filesystem for the database.

