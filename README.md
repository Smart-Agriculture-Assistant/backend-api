# Smart Agriculture Assistant — Backend

REST API for the Smart Agriculture Assistant graduation project.
Stack: Node.js 20, Express, Mongoose (MongoDB Atlas), Jest + Supertest, express-validator, Morgan.

## Quick start

```bash
nvm use                       # Node 20
cp .env.example .env          # fill in MONGODB_URI and JWT_ACCESS_SECRET
npm install
npm run db:indexes            # create indexes once
npm run seed                  # optional demo user: demo@example.com / Password123!
npm run dev                   # http://localhost:3000/api/v1/health
```

With Docker instead: `docker compose up` (add `--profile local-db` for a local MongoDB).

## Scripts

| Command              | What it does                                |
| -------------------- | ------------------------------------------- |
| `npm run dev`        | Start with auto-reload                      |
| `npm run lint`       | ESLint                                      |
| `npm run format`     | Prettier                                    |
| `npm run docs:lint`  | Validate `docs/openapi.yaml`                |

## Structure

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). API contract: [`docs/openapi.yaml`](docs/openapi.yaml).

## Deploy (single VM)

```bash
docker compose -f docker-compose.staging.yml up -d --build   # port 3100, .env.staging
docker compose -f docker-compose.prod.yml up -d --build      # port 3000, .env.production
```

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md).
