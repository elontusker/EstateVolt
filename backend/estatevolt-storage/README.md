# EstateVolt SQLite persistence

The Vite development and preview servers expose the application data endpoint.
The React property context loads and saves buildings, flats, monthly statements,
expenses and maintenance requests through that endpoint. Add Rent Payment
updates the monthly statement in the context and is persisted automatically.

## Running locally

Use Node 24 or newer, then install dependencies and run `pnpm dev`.
The database is created at `data/estatevolt.sqlite3` on first use.
Set `ESTATEVOLT_DB_PATH` to use another persistent file location.
For a built app, run `pnpm build` followed by `pnpm preview`.
A static file host alone cannot serve the database endpoint.

## Existing data

When the database is empty, the first browser session initializes it from
that browser's existing EstateVolt local data, or the app's sample data
when no local data exists. Later sessions load the database. Existing browser
storage is retained as a migration copy. Back up the database file before
moving or replacing it.

Updates are serialized in the browser. If another session has saved a newer
revision, the app displays a conflict message and asks the user to reload.
Reloading discards that tab's unsaved changes.

## Scope

This is a local development integration. The endpoint has no account or
permission enforcement. Do not use it for shared or production tenant data
until the required access controls are implemented. The SQLite file requires
persistent storage. The snapshot approach is intended for small installations.

## Tests

Run `node --test backend/estatevolt-storage/*.test.mjs`.
