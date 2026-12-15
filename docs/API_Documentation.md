# API Documentation

The API contract is maintained in [`openapi.yaml`](./openapi.yaml). Base path: `/api/v1`.

## Conventions

- JSON in, JSON out.
- Authentication: `Authorization: Bearer <accessToken>`.
- Errors always look like `{ "error": { "message": "...", "details": [...] } }`.
- Status codes: 400 bad request, 401 unauthenticated, 404 not found, 409 conflict,
  422 validation failed, 501 not implemented yet.

## Modules

| Module  | Path       | Status      |
| ------- | ---------- | ----------- |
| Health  | `/health`  | Done        |
| Auth    | `/auth/*`  | Done        |
| Profile | `/profile` | Done        |
| Plants  | `/plants`  | Not started |
| Disease | `/disease` | Not started |
| Care    | `/care`    | Not started |
| Chatbot | `/chatbot` | Not started |
| Growth  | `/growth`  | Not started |
