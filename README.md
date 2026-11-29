# Feature Flag Management

A small internal tool for viewing, creating and toggling feature flags. It has an Express API and a React UI, written in TypeScript and sharing one set of types.

## Features

- List flags, with search and an on/off filter
- Create flags (keys like `new-checkout`) and toggle them on/off
- Versioned updates: if someone else changed a flag first, the update is rejected (409) and the UI shows the latest state instead of overwriting it
- Audit log of every change (who, when, what changed, request ID), stored with the flags
- Flags are saved to a JSON file; writes are atomic so a crash can't corrupt it

## Getting started

Requires Node.js 22+.

```sh
npm install
npm run dev      # API on http://localhost:3000, UI via Vite (proxies /api)
```

Open the URL Vite prints (usually http://localhost:5173).

To run a production build:

```sh
npm run build
npm start        # serves the API from dist/
```

| Script          | What it does                                   |
| --------------- | ---------------------------------------------- |
| `npm run dev`   | Run API and UI together with hot reload        |
| `npm run build` | Build the UI and the server into `dist/`       |
| `npm start`     | Run the built server (`dist/server/index.js`)  |

## Configuration

| Variable    | Default           | Purpose                                    |
| ----------- | ----------------- | ------------------------------------------ |
| `PORT`      | `3000`            | API port                                   |
| `DATA_FILE` | `data/flags.json` | Where flags and audit log are stored       |
| `LOG_LEVEL` | `info`            | Pino log level                             |
| `NODE_ENV`  | –                 | `production` turns off pretty logs         |

## API

All responses use `{ data: ... }`; errors return `{ title, status, detail, errors?, current? }`. Send an `x-actor` header to record who made a change.

| Method  | Path              | Body                                   |
| ------- | ----------------- | -------------------------------------- |
| `GET`   | `/api/flags`      | – (query: `q`, `enabled=true\|false`)  |
| `GET`   | `/api/flags/:key` | –                                      |
| `POST`  | `/api/flags`      | `{ key, description?, enabled? }`      |
| `PATCH` | `/api/flags/:key` | `{ version, enabled?, description? }`  |
| `GET`   | `/healthz`        | –                                      |

## Project layout

```
src/
  client/   React UI (Vite)
  server/   Express API: routes → service → repository
  shared/   Types used by both
data/       Flag storage (JSON)
```

## Decisions and tradeoffs
- **Optimistic  concurrency with a `version` field**
Toggling a flag is a high-impact action. If two people edit the same flag, the second write gets a `409` that includes the current state, instead of silently overwriting the first

- **Audit log from day one.** "Who turned this on?" is the first question asked in an incident.

- **Observability.** pino writes structured JSON logs with the request ID on every line. Domain events (`flag created`, `flag updated` with the change details) are logged as well as access logs.

- **Storage is a JSON file behind an interface.**

- **Search is client-side in the UI.**

## If I had another day
1. **Environment** Create dev/staging/prod, so a flag has a state per env.

2. **Event History** Add UI interface to display the flag change history.

3. **Database persistence** Instead of storing the flag and audit information in a json file I would use actual database.

4. Pagination and server-side searc once the list gets long.

5. Delete functionality.

6. Write Unit test cases.
