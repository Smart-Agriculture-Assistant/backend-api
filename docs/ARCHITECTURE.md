# Architecture

Backend for the Smart Agriculture Assistant. The Phase 1 design lives on the Miro board
and the proposal deck; the API contract is `docs/openapi.yaml` (and the Notion page
"Smart Agriculture Assistant — API Documentation"). Add the links here.

## Decisions

- Node.js + Express, plain JavaScript (ESM), Mongoose
- MongoDB Atlas, with Atlas Vector Search as the vector store for the RAG chatbot
- Hosted LLM API behind `src/integrations/llm`
- Firebase Cloud Messaging for push, behind `src/integrations/fcm`
- Images stored on a local Docker volume (`UPLOADS_DIR`)
- Auth: short-lived JWT access token + rotating opaque refresh token (`refresh_tokens` collection)
- Weather is used internally only (`src/integrations/weather`), not a public endpoint
- Deployment: single VM + Atlas + free static hosting for the web client; staging is a second Compose project

## Code layout

```
src/
  config/        env loading (fails fast on missing vars), db connection
  common/        AppError, middleware (authenticate, validate, errorHandler), utils
  modules/       one folder per feature: routes -> controller -> service -> model
  integrations/  external services behind small interfaces (mock these in tests)
  app.js         Express app (no listen, so tests can import it)
  server.js      connects to the DB and starts listening
```

Rules of thumb: controllers only handle HTTP, services hold the logic, models only define
schemas. Modules do not import each other's models directly; go through the other module's service.

## Atlas Vector Search

Mongoose does not create vector indexes. Create the index in Atlas and paste its JSON
definition here so it is versioned with the code.
