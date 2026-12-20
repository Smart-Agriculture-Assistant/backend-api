# Smart Agriculture Assistant: Backend

REST API for the Smart Agriculture Assistant graduation project (the app is called Sidora).
Stack: Node.js 20+, Express 5, Mongoose 9 (MongoDB Atlas), express-validator, Jest + Supertest.

## What works today

| Area    | Endpoints                                                                                                             |
| ------- | --------------------------------------------------------------------------------------------------------------------- |
| Sign-in | email + password, phone + SMS code, Google, guest (and guest upgrade), refresh, logout, change password               |
| Profile | get, update (governorate, city, language, userType, coordinates), delete account, reminder settings. Also under `/me` |
| Plants  | the plant catalog, places, my plants                                                                                  |
| Care    | today's list (calculated from the plants, the weather and what was done), complete, undo, snooze, skip, soil-wet      |

Everything else in [`docs/API_Documentation.md`](docs/API_Documentation.md) is planned and answers `501 not_implemented`.
Errors always look like `{ "error": { "code", "message", "details" } }`, and `message` follows the `Accept-Language` header (`ar` or `en`, Arabic by default).

## Quick start

```bash
cp .env.example .env          # fill in MONGODB_URI and JWT_ACCESS_SECRET (never commit .env)
npm install
npm run dev                   # http://localhost:3000/api/v1/health
```

Set `TRUST_PROXY=0` in `.env` when running locally without a proxy.
The first start adds the four catalog plants and syncs the database indexes by itself.

To try phone sign-in without an SMS provider, put a number in `OTP_TEST_PHONES` (for example `+201000000000`): it gets no SMS and always accepts the code `123456`. For Google sign-in set `GOOGLE_CLIENT_IDS`.

## Scripts

| Command                           | What it does                                               |
| --------------------------------- | ---------------------------------------------------------- |
| `npm run dev`                     | Start with auto-reload                                     |
| `npm start`                       | Start (what Render runs)                                   |
| `npm test`                        | All tests, against a real MongoDB (see below)              |
| `npm run lint` / `npm run format` | ESLint / Prettier                                          |
| `npm run docs:lint`               | Validate `docs/openapi.yaml`                               |
| `npm run seed`                    | Add missing catalog plants (never changes an existing row) |
| `npm run sync-indexes`            | Make the MongoDB indexes match the schemas                 |

## Tests

`npm test` starts a temporary MongoDB with `mongodb-memory-server`. The first run downloads a MongoDB binary (about 100 MB, needs internet), then it is cached. To use a MongoDB you already have, set `TEST_MONGODB_URI=mongodb://127.0.0.1:27017` (each test file makes its own database and drops it).

The tests cover the sign-in methods, error codes and languages, profile, catalog, places, plants, the care rules (the 11 cases from the Flutter team) and the care flow day by day with a controlled clock, starting the real server on `PORT`, rate limits behind a proxy, upgrading an old database, and that `docs/openapi.yaml` matches the real routes.

## Documentation

| File                                                     | What                                                                       |
| -------------------------------------------------------- | -------------------------------------------------------------------------- |
| [`docs/openapi.yaml`](docs/openapi.yaml)                 | Exact shape of every built endpoint (checked against the routes by a test) |
| [`docs/API_Documentation.md`](docs/API_Documentation.md) | The API in words: conventions, error codes, built and planned endpoints    |
| [`docs/CARE_RULES.md`](docs/CARE_RULES.md)               | The watering rules and their test cases                                    |
| [`docs/CONTRACT_STATUS.md`](docs/CONTRACT_STATUS.md)     | Every endpoint of the Flutter contract and where it stands                 |
| [`docs/CHANGELOG.md`](docs/CHANGELOG.md)                 | What changed, what the app must update, and the steps before deploying     |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)           | Decisions and code layout                                                  |

Change a route, change `openapi.yaml` in the same commit: `npm test` fails if they differ.

## Deploying to Render

Set the variables from `.env.example` in the Render dashboard (at least `MONGODB_URI`, `JWT_ACCESS_SECRET`; `NODE_ENV=production`). Render provides `PORT` itself. Render's free disk is ephemeral, so do not store uploaded images on it. Read **Before you deploy** in [`docs/CHANGELOG.md`](docs/CHANGELOG.md) first.
