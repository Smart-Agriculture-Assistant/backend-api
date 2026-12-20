# Architecture

Backend for the Smart Agriculture Assistant (the app is called Sidora). The Phase 1 design lives on the Miro board and the proposal deck. The API is described in three files that are kept in step:

- [`openapi.yaml`](openapi.yaml): the exact shape of every **built** endpoint. A test (`tests/openapi.test.js`) fails if it and the routes differ.
- [`API_Documentation.md`](API_Documentation.md): the same endpoints in words, plus the **planned** ones.
- [`CONTRACT_STATUS.md`](CONTRACT_STATUS.md): every endpoint of the Flutter team's contract and where it stands.

## Decisions

- Node.js 20+ and Express 5, plain JavaScript (ESM), Mongoose 9.
- MongoDB Atlas, with Atlas Vector Search as the vector store for the RAG chatbot (later).
- **Sign-in:** email + password, phone + SMS code (OTP), Google, and guest. One `users` collection; `email`, `phone` and `googleId` are each unique only when present (partial unique indexes), so a guest has none of them. A guest can be upgraded and keeps the same user id.
- **Tokens:** a 15 minute JWT access token (HS256, role in the token) and a rotating opaque refresh token (`refresh_tokens`, stored as a SHA-256 hash, 30 days). Refresh is one atomic update, so a token can be used once.
- **Errors:** every error is `{ error: { code, message, details } }`. Services throw `AppError(status, code)` and never write user-facing text; the error handler builds `message` from `src/common/i18n/messages.js` in the language of the request.
- **Language:** `Accept-Language: ar | en`, Arabic by default and as the fallback for any text without an English version. All user-facing text (error messages, catalog names) lives in `messages.js` or in `{ ar, en }` fields in the database. The API sends codes for everything the app can write itself (`reason: "hot_day"`).
- **Time:** "today" is the calendar day in `Africa/Cairo` (`APP_TIME_ZONE`). Calendar days are stored and sent as `YYYY-MM-DD` strings so they cannot shift by a day; moments are UTC ISO strings. `src/common/utils/clock.js` is the only place that reads the current time, so tests can move it.
- **Care is calculated on request.** `GET /care/today` computes what is due from the plants, the weather and what was done (pure rules in `src/modules/care/care.rules.js`, described in [`CARE_RULES.md`](CARE_RULES.md)). No nightly job: Render's free server sleeps. A small `care_tasks` row per plant and type only carries the stable task id and the snooze.
- **Weather:** Open-Meteo (no key), used internally by the care module (`src/integrations/weather`), cached about an hour, and optional: when it fails the list is calculated without it. Location: the user's `lat`/`lng`, else `city`, else `governorate` (a table of the 27 governorate capitals), else Cairo.
- **SMS:** behind `src/integrations/sms` (`console` for development, `twilio` for real). Phones in `OTP_TEST_PHONES` get no SMS and accept a fixed code, so the app can be built before an SMS provider is chosen.
- **Google:** the app sends the Google ID token; the server checks it with `google-auth-library` against `GOOGLE_CLIENT_IDS`.
- Hosted LLM API behind `src/integrations/llm` and Firebase Cloud Messaging behind `src/integrations/fcm` (both later).
- **Deployment:** Render (web service) + Atlas. Render's disk is **ephemeral** unless a (paid) persistent disk is attached, so images saved to `UPLOADS_DIR` would be lost on every deploy. Decide where images go (a persistent disk or object storage) before building uploads. The server trusts one proxy hop (`TRUST_PROXY=1`) so rate limits count each user by their own IP.
- On start the server syncs the MongoDB indexes with the schemas (`SYNC_INDEXES_ON_START`, also `npm run sync-indexes`) and adds missing catalog plants (`npm run seed`; it never overwrites a row).

## Code layout

```
src/
  config/        env loading (fails fast on missing vars), db connection, index sync
  common/
    errors/      AppError
    i18n/        messages.js (all user-facing text, ar + en), language resolution
    middleware/  authenticate, validate, language, rateLimit, errorHandler, notFound
    utils/       clock, dates (Cairo days), pagination, duration, pick, ...
  integrations/  external services behind small objects (replace them in tests)
    weather/ sms/ google/
  modules/       one folder per feature: routes -> controller -> service -> model
    auth/ profile/ plants/ (catalog) places/ userPlants/ care/ health/
    planned.routes.js   designed but not built: 501 not_implemented at the documented paths
  scripts/       seed.js, syncIndexes.js
  app.js         Express app (no listen, so tests can import it)
  server.js      connects, syncs indexes, seeds the catalog, listens on PORT
tests/           Jest + Supertest against a real MongoDB (mongodb-memory-server)
docs/            openapi.yaml, API_Documentation.md, CARE_RULES.md, CONTRACT_STATUS.md, CHANGELOG.md
```

Rules of thumb: controllers only handle HTTP, services hold the logic, models only define schemas. Modules do not import each other's models directly; go through the other module's service. (When a module must react to another, it registers a hook instead of importing it: `userPlantsService.onPlantsRemoved` lets the care module delete tasks and logs without a circular import.)

## Atlas Vector Search

Mongoose does not create vector indexes. Create the index in Atlas and paste its JSON definition here so it is versioned with the code. (Not needed until the chatbot is built.)
