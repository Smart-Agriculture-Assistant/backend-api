# Smart Agriculture Assistant API Documentation

Version 1.1.0, updated 2026-12-20. Base URL: `https://backend-api-qu53.onrender.com/api/v1` (replace the host).

**Status legend:** ✅ = built, tested, and listed in [`openapi.yaml`](openapi.yaml) (a test fails if the two ever differ). 🗓 = planned: design only. A planned path already answers `501 not_implemented` (after authentication), and its shape may still change; it will follow the conventions below. _Proposed_ and _Assumption_ mark values that are not in the proposal deck. Rate limits, file limits and token lifetimes are proposed defaults, not measured values.

Related files: [`CONTRACT_STATUS.md`](CONTRACT_STATUS.md) (every endpoint of the Flutter team's contract, and where it stands), [`CARE_RULES.md`](CARE_RULES.md) (the watering rules and their test cases), [`CHANGELOG.md`](CHANGELOG.md) (what changed for the app in 1.1.0).

## Conventions

- JSON over HTTPS, camelCase, ObjectId strings. Send `Content-Type: application/json` (`multipart/form-data` for future uploads).
- **Dates.** Moments (`createdAt`, `snoozedUntil`) are ISO 8601 in UTC, like `2026-12-20T13:00:00.000Z`; requests may use any offset, like `2026-12-20T15:00:00+02:00`. Calendar days (`plantingDate`, `addedOn`, `lastWateredOn`, `date`) are `YYYY-MM-DD`. **"Today" is always the date in `Africa/Cairo`**, never the UTC date and never the phone's date.
- **Authentication.** `Authorization: Bearer <accessToken>` on every protected route. `401 unauthorized` is sent only when the token is missing, wrong or expired; the app then calls `/auth/refresh` and repeats the request.
- **Language.** The app sends `Accept-Language: ar` or `en`. Error messages and catalog names come back in that language; Arabic is used when the header is missing or unsupported, and when a text has no English version yet. The answer carries `Content-Language`. The API sends **codes** (`basil`, `balcony`, `hot_day`) for everything the app can write itself, and the app writes the text.
- **Lists.** `?page=1&limit=20` (`limit` 1 to 100), answer `{ "data": [...], "meta": { "page", "limit", "total", "totalPages" } }`.
- **Other users' data.** A place, plant or task that belongs to someone else answers `404`, the same as one that does not exist.
- **Errors.** Every error has the same shape. Check `code` in the app; `message` is already translated and safe to show:

```json
{
  "error": {
    "code": "validation_failed",
    "message": "بعض البيانات غير صحيحة",
    "details": [
      { "field": "email", "code": "email_invalid", "message": "البريد الإلكتروني غير صحيح" }
    ]
  }
}
```

`details` is `[]` except for `validation_failed`, where it lists every wrong field.

### Error codes

| code                                                         | HTTP | When                                                     |
| ------------------------------------------------------------ | ---- | -------------------------------------------------------- |
| `unauthorized`                                               | 401  | Access token missing, wrong or expired                   |
| `forbidden`                                                  | 403  | Role is not allowed (admin routes, later)                |
| `invalid_credentials`                                        | 401  | Login: wrong email or password                           |
| `invalid_refresh_token`                                      | 401  | Refresh: unknown, used, revoked or expired               |
| `invalid_otp`                                                | 401  | Wrong, used or expired SMS code                          |
| `invalid_google_token`                                       | 401  | Google token not valid for this app                      |
| `wrong_password`                                             | 400  | Current password wrong (change password, delete account) |
| `no_password_set`                                            | 400  | The account has no password (phone, Google, guest)       |
| `email_taken`, `phone_taken`, `google_taken`                 | 409  | Already used by another account                          |
| `not_a_guest`                                                | 409  | Upgrade called by a normal account                       |
| `validation_failed`                                          | 422  | A field is wrong, see `details`                          |
| `rate_limited`                                               | 429  | Too many requests (see `Retry-After` when sent)          |
| `provider_unavailable`                                       | 503  | SMS or Google sign-in is not configured or is down       |
| `plant_not_found`, `place_not_found`, `user_plant_not_found` | 404  | Unknown, malformed id, or not yours                      |
| `task_not_found`                                             | 404  | Unknown, malformed id, or not yours                      |
| `task_not_due`                                               | 409  | Complete on a task not due today and not done today      |
| `nothing_to_undo`                                            | 409  | Undo with nothing done today                             |
| `task_not_skippable`                                         | 409  | Skip on a task that is not optional                      |
| `route_not_found`                                            | 404  | No such path                                             |
| `invalid_json`                                               | 400  | Body is not valid JSON                                   |
| `payload_too_large`                                          | 413  | Body over 1 MB                                           |
| `already_exists`                                             | 409  | A duplicate that no specific code covers                 |
| `bad_request`                                                | 4xx  | Any other client error                                   |
| `not_implemented`                                            | 501  | Designed but not built yet                               |
| `internal_error`                                             | 500  | A bug on our side                                        |

### Field codes (inside `details[].code`)

`field_required`, `field_invalid`, `email_invalid`, `password_length` (8 to 72 characters and at most 72 bytes), `password_same_as_current`, `phone_invalid`, `otp_format` (6 digits), `name_length` (1 to 100), `nickname_length` (1 to 40), `text_length`, `language_invalid`, `user_type_invalid`, `enum_invalid`, `id_invalid`, `date_invalid`, `date_in_future`, `lat_invalid`, `lng_invalid`, `coordinates_pair`, `page_invalid`, `limit_invalid`, `no_fields` (a PATCH with nothing to change), `snooze_invalid`, `time_invalid`, `boolean_invalid`, `auth_method_required`.

### Rate limits (proposed defaults, per client IP)

| Endpoints                                 | Limit                                                     |
| ----------------------------------------- | --------------------------------------------------------- |
| `/auth/register`, `/auth/login`           | 10 per 15 minutes (shared)                                |
| `/auth/otp/request`                       | 5 per 15 minutes, and one code per phone every 60 seconds |
| `/auth/otp/verify`, `/auth/guest/upgrade` | 10 per 15 minutes                                         |
| `/auth/google`                            | 20 per 15 minutes                                         |
| `/auth/guest`                             | 20 per hour                                               |
| `/auth/refresh`                           | 60 per 15 minutes                                         |

The API trusts one proxy hop (`TRUST_PROXY=1`) so each user is counted by their own IP behind Render.

## Endpoint index

| ID          | Method | URL                                               | Name                             | Auth           | Status |
| ----------- | ------ | ------------------------------------------------- | -------------------------------- | -------------- | ------ |
| API-AUTH-01 | POST   | `/auth/register`                                  | Register                         | public         | ✅     |
| API-AUTH-02 | POST   | `/auth/login`                                     | Log in                           | public         | ✅     |
| API-AUTH-03 | POST   | `/auth/refresh`                                   | Refresh tokens                   | public         | ✅     |
| API-AUTH-04 | POST   | `/auth/logout`                                    | Log out                          | token optional | ✅     |
| API-AUTH-05 | POST   | `/auth/change-password`                           | Change password                  | user           | ✅     |
| API-AUTH-06 | POST   | `/auth/otp/request`                               | Send an SMS code                 | public         | ✅     |
| API-AUTH-07 | POST   | `/auth/otp/verify`                                | Sign in with the SMS code        | public         | ✅     |
| API-AUTH-08 | POST   | `/auth/google`                                    | Sign in with Google              | public         | ✅     |
| API-AUTH-09 | POST   | `/auth/guest`                                     | Start as a guest                 | public         | ✅     |
| API-AUTH-10 | POST   | `/auth/guest/upgrade`                             | Upgrade a guest                  | user           | ✅     |
| API-USR-01  | GET    | `/profile` (also `/me`)                           | Get my profile                   | user           | ✅     |
| API-USR-02  | PATCH  | `/profile` (also `/me`)                           | Update my profile                | user           | ✅     |
| API-USR-03  | DELETE | `/profile` (also `/me`)                           | Delete my account                | user           | ✅     |
| API-USR-04  | GET    | `/profile/reminders` (also `/me/reminders`)       | Get reminder settings            | user           | ✅     |
| API-USR-05  | PUT    | `/profile/reminders` (also `/me/reminders`)       | Replace reminder settings        | user           | ✅     |
| API-PLC-01  | GET    | `/places`                                         | List my places                   | user           | ✅     |
| API-PLC-02  | POST   | `/places`                                         | Add a place                      | user           | ✅     |
| API-PLT-01  | GET    | `/plants`                                         | List catalog plants              | user           | ✅     |
| API-PLT-02  | GET    | `/plants/{plantId}`                               | Get catalog plant                | user           | ✅     |
| API-PLT-03  | GET    | `/user-plants`                                    | List my plants                   | user           | ✅     |
| API-PLT-04  | POST   | `/user-plants`                                    | Add a plant to My Plants         | user           | ✅     |
| API-PLT-05  | GET    | `/user-plants/{userPlantId}`                      | Get my plant                     | user           | ✅     |
| API-PLT-06  | PATCH  | `/user-plants/{userPlantId}`                      | Update my plant                  | user           | ✅     |
| API-PLT-07  | DELETE | `/user-plants/{userPlantId}`                      | Remove my plant                  | user           | ✅     |
| API-CAR-04  | GET    | `/care/today`                                     | Get today's care                 | user           | ✅     |
| API-CAR-05  | PATCH  | `/care-tasks/{taskId}`                            | Snooze a task                    | user           | ✅     |
| API-CAR-06  | POST   | `/care-tasks/{taskId}/complete`                   | Complete a task                  | user           | ✅     |
| API-CAR-07  | POST   | `/care-tasks/{taskId}/undo`                       | Undo a completed task            | user           | ✅     |
| API-CAR-08  | POST   | `/care-tasks/{taskId}/skip`                       | Skip an optional task            | user           | ✅     |
| API-CAR-09  | POST   | `/care-tasks/{taskId}/soil-wet`                   | Soil is still wet                | user           | ✅     |
| API-REC-01  | POST   | `/recommendations`                                | Get plant recommendations        | user           | 🗓      |
| API-REC-02  | GET    | `/recommendations`                                | List my recommendations          | user           | 🗓      |
| API-REC-03  | GET    | `/recommendations/{recommendationId}`             | Get a recommendation             | user           | 🗓      |
| API-CAR-01  | GET    | `/user-plants/{userPlantId}/care-plan`            | Get care plan                    | user           | 🗓      |
| API-CAR-02  | POST   | `/user-plants/{userPlantId}/care-plan/regenerate` | Regenerate care plan             | user           | 🗓      |
| API-CAR-03  | GET    | `/care-tasks`                                     | List care tasks                  | user           | 🗓      |
| API-DIS-01  | POST   | `/detections`                                     | Detect plant disease             | user           | 🗓      |
| API-DIS-02  | POST   | `/detections/{detectionId}/answers`               | Submit questionnaire answers     | user           | 🗓      |
| API-DIS-03  | GET    | `/detections`                                     | List my detections               | user           | 🗓      |
| API-DIS-04  | GET    | `/detections/{detectionId}`                       | Get a detection                  | user           | 🗓      |
| API-CHT-01  | POST   | `/chat/conversations`                             | Create a conversation            | user           | 🗓      |
| API-CHT-02  | GET    | `/chat/conversations`                             | List my conversations            | user           | 🗓      |
| API-CHT-03  | GET    | `/chat/conversations/{conversationId}`            | Get a conversation               | user           | 🗓      |
| API-CHT-04  | POST   | `/chat/conversations/{conversationId}/messages`   | Send a message                   | user           | 🗓      |
| API-GRW-01  | GET    | `/user-plants/{userPlantId}/growth`               | List growth records              | user           | 🗓      |
| API-GRW-02  | POST   | `/user-plants/{userPlantId}/growth`               | Add a growth record              | user           | 🗓      |
| API-GRW-03  | GET    | `/user-plants/{userPlantId}/care-logs`            | List care log                    | user           | 🗓      |
| API-KNW-01  | GET    | `/knowledge/articles`                             | List articles                    | public         | 🗓      |
| API-KNW-02  | GET    | `/knowledge/articles/{articleId}`                 | Get an article                   | public         | 🗓      |
| API-KNW-03  | GET    | `/knowledge/diseases`                             | List diseases                    | public         | 🗓      |
| API-KNW-04  | GET    | `/knowledge/diseases/{diseaseId}`                 | Get a disease                    | public         | 🗓      |
| API-NTF-01  | GET    | `/notifications`                                  | List notifications               | user           | 🗓      |
| API-NTF-02  | PATCH  | `/notifications/{notificationId}/read`            | Mark notification as read        | user           | 🗓      |
| API-ADM-01  | POST   | `/admin/articles`                                 | Create an article                | admin          | 🗓      |
| API-ADM-02  | PATCH  | `/admin/articles/{articleId}`                     | Update an article                | admin          | 🗓      |
| API-ADM-03  | DELETE | `/admin/articles/{articleId}`                     | Delete an article                | admin          | 🗓      |
| API-ADM-04  | POST   | `/admin/articles/{articleId}/publish`             | Publish an article               | admin          | 🗓      |
| API-ADM-05  | POST   | `/admin/articles/{articleId}/unpublish`           | Unpublish an article             | admin          | 🗓      |
| API-ADM-06  | POST   | `/admin/diseases`                                 | Create a disease entry           | admin          | 🗓      |
| API-ADM-07  | PATCH  | `/admin/diseases/{diseaseId}`                     | Update a disease entry           | admin          | 🗓      |
| API-ADM-08  | DELETE | `/admin/diseases/{diseaseId}`                     | Delete a disease entry           | admin          | 🗓      |
| API-ADM-09  | POST   | `/admin/plants`                                   | Create a catalog plant           | admin          | 🗓      |
| API-ADM-10  | PATCH  | `/admin/plants/{plantId}`                         | Update a catalog plant           | admin          | 🗓      |
| API-ADM-11  | DELETE | `/admin/plants/{plantId}`                         | Deactivate a catalog plant       | admin          | 🗓      |
| INT-01      | POST   | `/internal/v1/recommend`                          | Recommend plants                 | service        | 🗓      |
| INT-02      | POST   | `/internal/v1/detect`                             | Detect disease                   | service        | 🗓      |
| INT-03      | POST   | `/internal/v1/chat`                               | Answer a question with RAG       | service        | 🗓      |
| INT-04      | POST   | `/internal/v1/index`                              | Index an article                 | service        | 🗓      |
| INT-05      | DELETE | `/internal/v1/index/{articleId}`                  | Remove an article from the index | service        | 🗓      |
| INT-06      | GET    | `/internal/v1/health`                             | Health check                     | service        | 🗓      |

## Auth

Sign-in methods: email + password, phone + SMS code, Google, and guest. All of them answer with the same tokens. A user can later add a method: a guest can be upgraded (same user id, so plants and tasks stay), and Google is linked to an email account when the verified Google email matches.

The auth answer (`AuthResult`):

```json
{
  "user": {
    "id": "665f1c2ab3c4d5e6f7a8b9c0",
    "name": "Sara",
    "email": "sara@example.com",
    "phone": null,
    "isGuest": false,
    "avatarUrl": null,
    "role": "user",
    "governorate": null,
    "city": null,
    "language": null,
    "userType": null,
    "lat": null,
    "lng": null,
    "createdAt": "2026-12-18T08:00:00.000Z"
  },
  "accessToken": "eyJhbGciOi...",
  "refreshToken": "q3Wm0...",
  "tokenType": "Bearer",
  "expiresIn": 900
}
```

`expiresIn` is the lifetime of the access token in seconds (900 by default). `/auth/otp/verify` and `/auth/google` also add `isNewUser` (true when the call created the account). Refresh tokens last 30 days and are stored only as a hash.

### API-AUTH-01 Register ✅

`POST /auth/register` (public)

- **Body:** `name` (1 to 100), `email` (valid, up to 254, stored lower case), `password` (see `password_length`).
- **Success:** `201` `AuthResult`.
- **Errors:** `409 email_taken`, `422 validation_failed`, `429 rate_limited`.

### API-AUTH-02 Log in ✅

`POST /auth/login` (public)

- **Body:** `email`, `password`.
- **Success:** `200` `AuthResult`.
- **Errors:** `401 invalid_credentials` (wrong password and unknown email look the same; accounts with no password also land here), `422`, `429`.

### API-AUTH-03 Refresh tokens ✅

`POST /auth/refresh` (public)

- **Body:** `refreshToken`.
- **Success:** `200` `{ accessToken, refreshToken, tokenType, expiresIn }`. The old refresh token stops working at once (rotation). Two parallel calls with the same token: one wins.
- **Errors:** `401 invalid_refresh_token`, `422`, `429`.

### API-AUTH-04 Log out ✅

`POST /auth/logout` (token optional)

- **Body:** `refreshToken` (optional). With it, that session ends. With no body but a valid access token, every session of the user ends.
- **Success:** `204`, always, so logging out twice is fine.

### API-AUTH-05 Change password ✅

`POST /auth/change-password` (user)

- **Body:** `currentPassword`, `newPassword` (must differ from the current one).
- **Success:** `204`. Every session of the user ends; sign in again.
- **Errors:** `400 wrong_password`, `400 no_password_set`, `422`.

### API-AUTH-06 Send an SMS code ✅

`POST /auth/otp/request` (public)

- **Body:** `phone` in international format (`+201001234567`). Egyptian local numbers such as `01001234567` or `0100 123 4567` are converted to `+20…`.
- **Success:** `204`. A 6 digit code valid for 5 minutes is sent in the language of `Accept-Language`.
- **Errors:** `422 phone_invalid`, `429 rate_limited` (`Retry-After: 60`, one code per phone per minute), `503 provider_unavailable`.
- **Test numbers:** phones listed in `OTP_TEST_PHONES` get no SMS and always accept `OTP_TEST_CODE` (default `123456`). Use them while the app is built; empty the list before launch.

### API-AUTH-07 Sign in with the SMS code ✅

`POST /auth/otp/verify` (public)

- **Body:** `phone`, `code` (6 digits).
- **Success:** `200` `AuthResult` + `isNewUser`. A new phone number creates the account (`name: null`).
- **Business rules:** a code works once; after 5 wrong tries it is dead and a new one is needed.
- **Errors:** `401 invalid_otp`, `422`, `429`.

### API-AUTH-08 Sign in with Google ✅

`POST /auth/google` (public)

- **Body:** `idToken` (from the Google sign-in SDK).
- **Success:** `200` `AuthResult` + `isNewUser`. Name and picture come from Google.
- **Business rules:** the token's audience must be one of `GOOGLE_CLIENT_IDS` (web, Android and iOS client ids). If the verified Google email belongs to an email account, Google is linked to that account.
- **Errors:** `401 invalid_google_token`, `503 provider_unavailable` (no client ids configured), `422`, `429`.

### API-AUTH-09 Start as a guest ✅

`POST /auth/guest` (public)

- **Body:** none.
- **Success:** `201` `AuthResult` with `user.isGuest: true` and no name, email or phone.
- **Errors:** `429`.

### API-AUTH-10 Upgrade a guest ✅

`POST /auth/guest/upgrade` (user, guests only)

- **Body:** exactly one method: `{ email, password, name? }`, or `{ phone, code }`, or `{ idToken }`.
- **Success:** `200` `AuthResult`, same `user.id`, `isGuest: false`. All earlier refresh tokens are revoked; the app must store the new tokens.
- **Business rules:** a taken phone is refused before the code is used up. If the email, phone or Google account already belongs to another account the answer is `409` and the guest stays a guest (merging two accounts is not built).
- **Errors:** `409 not_a_guest`, `409 email_taken | phone_taken | google_taken`, `401 invalid_otp | invalid_google_token`, `422 auth_method_required | …`, `429`.

## Users

All of these are also served under `/me` (the same handlers), because the Flutter contract calls the profile `/me`.

The user object is the one shown under **Auth**. `governorate` and `city` are codes such as `giza`, `cairo`, `aswan`, `kafr_el_sheikh` and choose the weather location (coordinates `lat`/`lng` win when both are set; Cairo is the default).

### API-USR-01 Get my profile ✅

`GET /profile` · `GET /me` (user)

- **Success:** `200` user object.

### API-USR-02 Update my profile ✅

`PATCH /profile` · `PATCH /me` (user)

- **Body (send only what changes, at least one):** `name` (1 to 100), `governorate` (1 to 60 or `null`), `city` (1 to 60 or `null`), `language` (`ar` | `en`), `userType` (`home` | `farm`), `lat` (-90 to 90), `lng` (-180 to 180). `lat` and `lng` go together; `null` for both clears them. Email, phone and role cannot be changed here.
- **Success:** `200` user object.
- **Errors:** `422` (`no_fields`, `coordinates_pair`, `language_invalid`, …).

### API-USR-03 Delete my account ✅

`DELETE /profile` · `DELETE /me` (user)

- **Body:** `{ "password": "…" }` for accounts that have a password. Guest, phone and Google accounts send no body.
- **Success:** `204`. Deletes the user and **all** their data: places, plants, tasks, care logs and sessions.
- **Errors:** `422 field_required` (password missing), `400 wrong_password`.

### API-USR-04 Get reminder settings ✅

`GET /profile/reminders` · `GET /me/reminders` (user)

- **Success:** `200` `{ "enabled": true, "time": "08:30", "water": true, "tasks": true, "seasonTips": false }` (these are the defaults).

### API-USR-05 Replace reminder settings ✅

`PUT /profile/reminders` · `PUT /me/reminders` (user)

- **Body:** all five fields: `enabled`, `water`, `tasks`, `seasonTips` (booleans) and `time` (`HH:MM`, 24 hours).
- **Success:** `200` the saved settings.
- **Errors:** `422 boolean_invalid | time_invalid`.
- The settings are stored; sending the push notification (FCM) and registering a device token are not built yet.

## Places

A user can have several places; each plant belongs to one.

### API-PLC-01 List my places ✅

`GET /places` (user) → `200` `{ "data": [{ "id": "665f1c2ab3c4d5e6f7a8b901", "kind": "balcony" }] }`, oldest first (no `meta`).

### API-PLC-02 Add a place ✅

`POST /places` (user)

- **Body:** `{ "kind": "balcony" }`. `kind` is `balcony` | `roof` | `garden` | `field`.
- **Success:** `201` `{ "id", "kind" }`.
- **Errors:** `422 enum_invalid`.

## Plants

### Catalog

The four plants the app has drawings for: `basil`, `mint`, `tomato`, `pepper`. Tell the Flutter team before adding a fifth. The numbers are planning values kept in the database so the data team can correct them (the seed adds missing plants on start and never overwrites a row).

### API-PLT-01 List catalog plants ✅

`GET /plants` (user)

- **Query:** `page`, `limit`, `difficulty` (`easy` | `medium` | `hard`), `search` (part of the code or of the Arabic or English name).
- **Success:** `200` `{ data: [Plant], meta }`, only active plants, ordered by code. `name` is in the language of `Accept-Language`.
- **Errors:** `422`.

```json
{
  "data": [
    {
      "id": "665f1c2ab3c4d5e6f7a8b9d1",
      "code": "basil",
      "name": "ريحان",
      "difficulty": "easy",
      "wateringIntervalDays": 2,
      "sunHoursMin": 6,
      "harvestDays": 45,
      "bestMonths": [3, 4, 5, 6, 7],
      "minPotSize": "small"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 4, "totalPages": 1 }
}
```

Seed values:

| code     | difficulty | wateringIntervalDays | sunHoursMin | harvestDays | bestMonths                | minPotSize |
| -------- | ---------- | -------------------- | ----------- | ----------- | ------------------------- | ---------- |
| `basil`  | easy       | 2                    | 6           | 45          | 3, 4, 5, 6, 7             | small      |
| `mint`   | easy       | 2                    | 3           | 60          | 2, 3, 4, 5, 9, 10, 11, 12 | small      |
| `tomato` | medium     | 2                    | 6           | 90          | 1, 2, 3, 8, 9             | large      |
| `pepper` | medium     | 3                    | 6           | 100         | 2, 3, 4, 7, 8             | medium     |

### API-PLT-02 Get a catalog plant ✅

`GET /plants/{plantId}` (user) → `200` one `Plant`. `404 plant_not_found` for an unknown, malformed or inactive id.

### My plants

### API-PLT-03 List my plants ✅

`GET /user-plants` (user)

- **Query:** `page`, `limit`.
- **Success:** `200` `{ data: [UserPlant], meta }`, **oldest first**. Care tasks are returned in this same order.

### API-PLT-04 Add a plant ✅

`POST /user-plants` (user)

- **Body:**

```json
{
  "plantId": "665f1c2ab3c4d5e6f7a8b9d1",
  "placeId": "665f1c2ab3c4d5e6f7a8b901",
  "potSize": "medium",
  "startedAs": "seedling",
  "nickname": null,
  "plantingDate": "2026-12-18"
}
```

Required: `plantId`, `placeId`, `potSize` (`small` | `medium` | `large`), `startedAs` (`seed` | `seedling` | `grown`). Optional: `nickname` (1 to 40), `plantingDate` (default today; not in the future).

- **Success:** `201` `UserPlant`. No care plan is returned; the first task comes from `GET /care/today`.

```json
{
  "id": "665f1c2ab3c4d5e6f7a8b9e1",
  "plant": { "id": "665f1c2ab3c4d5e6f7a8b9d1", "code": "basil", "name": "ريحان" },
  "placeId": "665f1c2ab3c4d5e6f7a8b901",
  "nickname": null,
  "potSize": "medium",
  "startedAs": "seedling",
  "stage": "seedling",
  "plantingDate": "2026-12-18",
  "addedOn": "2026-12-18",
  "lastWateredOn": null,
  "photoUrl": null
}
```

- **Business rules:** the first `stage` is `growing` when `startedAs` is `grown`, otherwise `seedling`. `addedOn` is the day it was added in the app; `plantingDate` can be earlier. `photoUrl: null` means the app shows its own picture. `stage` is one of `seedling`, `growing`, `flowering`, `fruiting`.
- **Errors:** `404 plant_not_found`, `404 place_not_found` (also for another user's place), `422`.

### API-PLT-05 Get my plant ✅

`GET /user-plants/{userPlantId}` (user) → `200` `UserPlant`. `404 user_plant_not_found`.

### API-PLT-06 Update my plant ✅

`PATCH /user-plants/{userPlantId}` (user)

- **Body (at least one):** `nickname` (or `null` to clear), `placeId`, `potSize`, `stage`, `plantingDate`.
- **Success:** `200` `UserPlant`.
- **Errors:** `404 user_plant_not_found | place_not_found`, `422 no_fields | enum_invalid | …`.

### API-PLT-07 Remove my plant ✅

`DELETE /user-plants/{userPlantId}` (user) → `204`. Deletes the plant's tasks and care logs too. `404 user_plant_not_found`.

**Changes from the 1.0.1 design:** `placeId` replaces `spaceType`; `potSize` (enum) replaces the free text `potType`; `stage` replaces `currentStage`; `startedAs`, `addedOn` and `lastWateredOn` are new; the catalog plant has `code`, `sunHoursMin`, `harvestDays`, `bestMonths`, `minPotSize`; `POST` returns the plant only (no care plan).

## Care

Today's list is **calculated when it is asked for** from the user's plants, today's weather and what was already done (nothing runs at night, because Render's free server may be asleep). The rules and their test cases are in [`CARE_RULES.md`](CARE_RULES.md). Only watering (`type: "water"`) exists today.

A task row exists per plant and type, so a plant's watering task keeps **the same `id` from day to day**.

Every task action (`complete`, `undo`, `skip`, `soil-wet`, snooze) answers `200` with the same body as `GET /care/today`, so the app redraws from one answer.

### API-CAR-04 Get today's care ✅

`GET /care/today` (user)

- **Success:** `200`
- **Business rules:**
  - Only tasks due today and still open. No tasks is `"tasks": []`, never an error.
  - Sorted like `GET /user-plants` (oldest plant first).
  - `date` is today in `Africa/Cairo`.
  - The weather comes from Open-Meteo for the user's `lat`/`lng`, else `city`, else `governorate`, else Cairo, cached about an hour. If it fails, `"weather": null` and the list is calculated without it.
  - `optional: true` would mean the app shows a skip button. Watering is always `false`.
  - `snoozedUntil` is shown only while it is still today.

```json
{
  "date": "2026-12-20",
  "weather": { "maxC": 20.1, "rainMm": 0 },
  "tasks": [
    {
      "id": "665f1c2ab3c4d5e6f7a8b9a1",
      "userPlantId": "665f1c2ab3c4d5e6f7a8b9e1",
      "placeId": "665f1c2ab3c4d5e6f7a8b901",
      "type": "water",
      "reason": "schedule",
      "amountCups": 1,
      "bestTime": "any",
      "optional": false,
      "snoozedUntil": null
    }
  ]
}
```

| Field        | Values                                                                                                                                          |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`       | `water` (later: `fertilize`, `prune`, `stake`, `repot`, `harvest`, `photo`, `treat`, `recheck`)                                                 |
| `reason`     | `schedule`, `hot_day`, `cold_day`, `rain`, `catch_up` (`first_day` is used internally for a plant added today, which is not due until tomorrow) |
| `amountCups` | small pot 0.5, medium 1, large 2                                                                                                                |
| `bestTime`   | `morning` from May to September, otherwise `any`                                                                                                |

### API-CAR-05 Snooze (postpone) a task ✅

`PATCH /care-tasks/{taskId}` (user)

- **Body:** `{ "snoozedUntil": "2026-12-20T15:00:00+02:00" }`, an ISO date-time **with an offset**, later today (Cairo date). `null` clears it.
- **Success:** `200` as `GET /care/today`; the task stays in today's list with `snoozedUntil` set.
- **Errors:** `404 task_not_found`, `422 snooze_invalid`.

### API-CAR-06 Complete a task ✅

`POST /care-tasks/{taskId}/complete` (user)

- **Success:** `200` as `GET /care/today`. Sets the plant's `lastWateredOn` to today, clears `noWaterBefore`, and writes a care log that keeps the old values for undo.
- **Business rules:** a double tap is safe (`200`, no second log, also when two taps arrive at the same moment). A task that is not due today and was not done today answers `409 task_not_due`. (Due is checked with the weather and also without it, so a weather change between showing the task and tapping does not block the user.)
- **Errors:** `404 task_not_found`, `409 task_not_due`.

### API-CAR-07 Undo ✅

`POST /care-tasks/{taskId}/undo` (user)

- **Success:** `200` as `GET /care/today`. **Same day only.** Puts back `lastWateredOn`, `noWaterBefore` and the snooze from before, and deletes that care log. Complete then undo gives exactly the list from before.
- **Errors:** `404 task_not_found`, `409 nothing_to_undo` (nothing done today, already undone, or the task was done on another day).

### API-CAR-08 Skip ✅

`POST /care-tasks/{taskId}/skip` (user)

- Only for tasks with `optional: true`. Watering is never optional, so today this always answers `409 task_not_skippable`. It is built so later task types (for example `photo`) can be skipped.

### API-CAR-09 "The soil is still wet" ✅

`POST /care-tasks/{taskId}/soil-wet` (user)

- **Success:** `200` as `GET /care/today`. Adds 1 to the plant's wet taps (at most 4; each one makes the watering interval 0.5 day longer) and sets `noWaterBefore` to tomorrow, so the task leaves today's list. Repeating it on the same day changes nothing. Works before the first watering too.
- **Errors:** `404 task_not_found`.

---

# Planned endpoints 🗓

Everything below is design only. These paths answer `501 not_implemented` (after authentication) until they are built. Shapes may change, and they will follow the conventions at the top: error format, `Accept-Language`, `{ data, meta }` lists, calendar days in `Africa/Cairo`, and codes instead of text. Where an example below still shows `400` for a bad field, the built API answers `422 validation_failed`. Not yet specified: Knowledge (4), Notifications (2), Admin (11) and Internal AI service (6) endpoints in the index.

## Recommendations

### API-REC-01 Get plant recommendations

`POST /recommendations`

Rank plants for the user's growing conditions.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** None
- **Headers:** `Authorization`, `Content-Type: application/json`
- **Request body:** `GrowingConditions` (JSON)
- **Validation:** spaceType, lightHours and temperatureRange are required; lightHours 0 to 24; temperatureRange.min <= max
- **Success:** `201` Ranked plants (`Recommendation`)
- **Error responses:** 400, 401, 429, 500, 502, 503, 504
- **Business rules:** Hard rule filters remove unsuitable plants first, then a weighted score ranks the rest; Score contributions are returned for transparency; An empty items list with limitingFactors is a valid 201 result; Result is stored (assumption A-03)
- **Database entities:** recommendations, recommendation_items, plants
- **Functional requirements:** FR-007, FR-008, FR-009, FR-010, FR-011 | **Use cases:** UC-05 | **Components:** CMP-08, CMP-14, CMP-17

Request example:

```json
{
  "spaceType": "balcony",
  "lightHours": 5,
  "temperatureRange": { "min": 14, "max": 30 },
  "humidity": "medium",
  "soil": "potting mix",
  "resources": "watering can",
  "experience": "beginner",
  "purpose": "cooking",
  "dimensions": { "widthCm": 60, "lengthCm": 120, "heightCm": 100 },
  "season": "winter"
}
```

Response example (`201`):

```json
{
  "id": "665f1c2ab3c4d5e6f7a8b9c9",
  "conditions": {
    "spaceType": "balcony",
    "lightHours": 5,
    "temperatureRange": { "min": 14, "max": 30 },
    "humidity": "medium",
    "soil": "potting mix",
    "resources": "watering can",
    "experience": "beginner",
    "purpose": "cooking",
    "dimensions": { "widthCm": 60, "lengthCm": 120, "heightCm": 100 },
    "season": "winter"
  },
  "items": [
    {
      "rank": 1,
      "plant": {
        "id": "665f1c2ab3c4d5e6f7a8b9d1",
        "name": "Basil",
        "category": "herb",
        "difficulty": "easy"
      },
      "score": 0.86,
      "breakdown": { "light": 0.9, "temperature": 0.8, "space": 0.9, "experience": 1.0 },
      "difficulty": "easy",
      "durationDays": 75,
      "requirements": {
        "light": "full sun, 6 hours",
        "temperature": "18-30 C",
        "humidity": "medium",
        "soil": "well drained",
        "space": "pot 20 cm"
      },
      "basicSteps": [
        "Fill a 20 cm pot with potting mix",
        "Sow seeds 0.5 cm deep",
        "Keep moist and place in sun"
      ]
    }
  ],
  "limitingFactors": [],
  "createdAt": "2026-11-17T09:02:00Z"
}
```

### API-REC-02 List my recommendations

`GET /recommendations`

List earlier recommendation results.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** `page` (Page number), `limit` (Items per page)
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` Recommendations (`RecommendationList`)
- **Error responses:** 401, 429, 500
- **Business rules:** None
- **Database entities:** recommendations, recommendation_items
- **Functional requirements:** FR-010 | **Use cases:** UC-05 | **Components:** CMP-08

Response example (`200`): a paginated list (`data` + `meta`) whose items have the same shape as the `Recommendation` object in API-REC-01.

### API-REC-03 Get a recommendation

`GET /recommendations/{recommendationId}`

Return one earlier recommendation.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `recommendationId` (ID of the recommendation)
- **Query parameters:** None
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` Recommendation (`Recommendation`)
- **Error responses:** 401, 404, 429, 500
- **Business rules:** None
- **Database entities:** recommendations, recommendation_items
- **Functional requirements:** FR-010 | **Use cases:** UC-05 | **Components:** CMP-08

Response example (`200`): the `Recommendation` object shown in API-REC-01.

## Care plans and task list 🗓

_The watering task is calculated on request (see Care above). The care-plan and task-list endpoints below are not part of the current build; their `weatherAdjusted`, `intervalDays` and `nextDueAt` fields describe an older design and will be revisited._

### API-CAR-01 Get care plan

`GET /user-plants/{userPlantId}/care-plan`

Return the care plan with its tasks and tips.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `userPlantId` (ID of the user plant)
- **Query parameters:** None
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` Care plan (`CarePlan`)
- **Error responses:** 401, 404, 429, 500
- **Business rules:** None
- **Database entities:** care_plans, care_tasks
- **Functional requirements:** FR-020 | **Use cases:** UC-07 | **Components:** CMP-09

Response example (`200`):

```json
{
  "id": "665f1c2ab3c4d5e6f7a8b9f1",
  "userPlantId": "665f1c2ab3c4d5e6f7a8b9e1",
  "weatherAdjusted": true,
  "version": 1,
  "generatedAt": "2026-11-17T09:05:02Z",
  "tasks": [
    {
      "id": "665f1c2ab3c4d5e6f7a8b9a1",
      "carePlanId": "665f1c2ab3c4d5e6f7a8b9f1",
      "userPlantId": "665f1c2ab3c4d5e6f7a8b9e1",
      "type": "watering",
      "intervalDays": 3,
      "nextDueAt": "2026-11-18T07:00:00Z",
      "status": "pending",
      "snoozedUntil": null
    }
  ],
  "tips": [
    "Keep the soil lightly moist during the seedling stage",
    "Move away from cold drafts in winter"
  ]
}
```

### API-CAR-02 Regenerate care plan

`POST /user-plants/{userPlantId}/care-plan/regenerate`

Rebuild the plan from the latest conditions, weather and feedback.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `userPlantId` (ID of the user plant)
- **Query parameters:** None
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` New plan version (`CarePlan`)
- **Error responses:** 401, 404, 429, 500
- **Business rules:** Watering interval is adjusted by temperature, humidity, season, pot and user feedback; Weather comes from Open-Meteo; if unavailable the base interval is used and weatherAdjusted is false; Version increases by 1
- **Database entities:** care_plans, care_tasks, care_logs
- **Functional requirements:** FR-021, FR-022 | **Use cases:** UC-07 | **Components:** CMP-09, CMP-15

Response example (`200`): the `CarePlan` object shown in API-CAR-01, with `version` increased by 1 (for example `2`).

### API-CAR-03 List care tasks

`GET /care-tasks`

List the user's care tasks.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** `page` (Page number), `limit` (Items per page), `userPlantId` (Only tasks of this plant), `status` (Filter by status), `dueBefore` (ISO date-time upper bound)
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` Care tasks (`CareTaskList`)
- **Error responses:** 401, 429, 500
- **Business rules:** None
- **Database entities:** care_tasks
- **Functional requirements:** FR-024 | **Use cases:** UC-08 | **Components:** CMP-09

Response example (`200`):

```json
{
  "data": [
    {
      "id": "665f1c2ab3c4d5e6f7a8b9a1",
      "carePlanId": "665f1c2ab3c4d5e6f7a8b9f1",
      "userPlantId": "665f1c2ab3c4d5e6f7a8b9e1",
      "type": "watering",
      "intervalDays": 3,
      "nextDueAt": "2026-11-18T07:00:00Z",
      "status": "pending",
      "snoozedUntil": null
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

## Disease Detection

### API-DIS-01 Detect plant disease

`POST /detections`

Upload a leaf image and get possible matches with confidence.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** None
- **Headers:** `Authorization`, `Content-Type: multipart/form-data`
- **Request body:** `DetectionUpload` (multipart)
- **Validation:** image is required: jpeg, png or webp, max 5 MB (proposed limit); File type is checked by content, not only by extension; userPlantId must belong to the caller
- **Success:** `201` Detection result (`Detection`)
- **Error responses:** 400, 401, 404, 413, 415, 429, 500, 502, 503, 504
- **Business rules:** Results are possible matches with a verify-with-an-expert note, not a diagnosis; When confidence is below the threshold, needsQuestionnaire is true and questions are returned (threshold is an open question OQ-02); The model version used is stored with the result; Image is stored on the local volume; only the path is stored in the database
- **Database entities:** disease_detections, diseases, model_versions, user_plants
- **Functional requirements:** FR-013, FR-014, FR-015, FR-016, FR-018, FR-019 | **Use cases:** UC-10 | **Components:** CMP-10, CMP-14, CMP-16, CMP-22

Request example:

```json
{
  "image": "(binary jpeg)",
  "userPlantId": "665f1c2ab3c4d5e6f7a8b9e1"
}
```

Response example (`201`):

```json
{
  "id": "665f1c2ab3c4d5e6f7a8b9b2",
  "userPlantId": "665f1c2ab3c4d5e6f7a8b9e1",
  "imageUrl": "/api/v1/media/f_8c2d41a9e7",
  "predictedLabel": "Tomato___Late_blight",
  "confidence": 0.91,
  "disease": {
    "id": "665f1c2ab3c4d5e6f7a8b9b3",
    "name": "Late blight",
    "classLabel": "Tomato___Late_blight"
  },
  "alternatives": [{ "label": "Tomato___Early_blight", "confidence": 0.06, "diseaseId": null }],
  "needsQuestionnaire": false,
  "questionnaire": [],
  "answers": null,
  "advice": {
    "symptoms": "Dark water-soaked patches on leaves",
    "treatment": "Remove affected leaves and improve airflow",
    "prevention": "Water at the base and avoid wet leaves overnight"
  },
  "verifyNote": "This is a possible match, not a diagnosis. Verify with an expert.",
  "modelVersion": "disease_cnn 1.0.0",
  "createdAt": "2026-11-17T10:00:00Z"
}
```

### API-DIS-02 Submit questionnaire answers

`POST /detections/{detectionId}/answers` (Assumption)

Answer the guided questions after a low-confidence result.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `detectionId` (ID of the detection)
- **Query parameters:** None
- **Headers:** `Authorization`, `Content-Type: application/json`
- **Request body:** `DetectionAnswersRequest` (JSON)
- **Validation:** answers has at least one item; questionId must exist in the detection's questionnaire
- **Success:** `200` Updated detection (`Detection`)
- **Error responses:** 400, 401, 404, 409, 429, 500
- **Business rules:** Only allowed when needsQuestionnaire is true; a second submission returns 409; Answers are combined with the top alternatives to give guidance (assumption A-10: questionnaire content is configured in the API)
- **Database entities:** disease_detections
- **Functional requirements:** FR-017 | **Use cases:** UC-11 | **Components:** CMP-10

Request example:

```json
{
  "answers": [
    { "questionId": "q1", "answer": "Daily" },
    { "questionId": "q2", "answer": "Less than 3 hours" }
  ]
}
```

Response example (`200`):

```json
{
  "id": "665f1c2ab3c4d5e6f7a8b9b9",
  "userPlantId": "665f1c2ab3c4d5e6f7a8b9e1",
  "imageUrl": "/api/v1/media/f_8c2d41a9e7",
  "predictedLabel": "Tomato___Late_blight",
  "confidence": 0.41,
  "disease": null,
  "alternatives": [{ "label": "Tomato___Early_blight", "confidence": 0.06, "diseaseId": null }],
  "needsQuestionnaire": false,
  "questionnaire": [
    {
      "questionId": "q1",
      "question": "How often have you watered in the last week?",
      "options": ["Daily", "Every 2-3 days", "Weekly"]
    },
    {
      "questionId": "q2",
      "question": "How much direct light does the plant get?",
      "options": ["Less than 3 hours", "3-6 hours", "More than 6 hours"]
    }
  ],
  "answers": { "q1": "Daily", "q2": "Less than 3 hours" },
  "advice": {
    "symptoms": "Yellowing can be caused by overwatering or low light",
    "treatment": "Water less often and move closer to light",
    "prevention": "Check that the pot drains"
  },
  "verifyNote": "This is a possible match, not a diagnosis. Verify with an expert.",
  "modelVersion": "disease_cnn 1.0.0",
  "createdAt": "2026-11-17T10:00:00Z"
}
```

### API-DIS-03 List my detections

`GET /detections`

Diagnosis history of the user.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** `page` (Page number), `limit` (Items per page), `userPlantId` (Only detections of this plant)
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` Detections (`DetectionList`)
- **Error responses:** 401, 429, 500
- **Business rules:** None
- **Database entities:** disease_detections
- **Functional requirements:** FR-018 | **Use cases:** UC-12 | **Components:** CMP-10

Response example (`200`): a paginated list (`data` + `meta`) whose items have the same shape as the `Detection` object in API-DIS-01.

### API-DIS-04 Get a detection

`GET /detections/{detectionId}`

Return one detection.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `detectionId` (ID of the detection)
- **Query parameters:** None
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` Detection (`Detection`)
- **Error responses:** 401, 404, 429, 500
- **Business rules:** None
- **Database entities:** disease_detections, diseases
- **Functional requirements:** FR-018 | **Use cases:** UC-12 | **Components:** CMP-10

Response example (`200`): the `Detection` object shown in API-DIS-01.

## Chatbot

### API-CHT-01 Create a conversation

`POST /chat/conversations`

Start a new conversation.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** None
- **Headers:** `Authorization`, `Content-Type: application/json`
- **Request body:** `ChatConversationCreate` (JSON)
- **Validation:** title max 80 characters; defaults to a title made from the first message
- **Success:** `201` Conversation created (`ChatConversation`)
- **Error responses:** 400, 401, 429, 500
- **Business rules:** None
- **Database entities:** chat_conversations
- **Functional requirements:** FR-027 | **Use cases:** UC-13 | **Components:** CMP-11

Request example:

```json
{
  "title": "Yellow basil leaves"
}
```

Response example (`201`):

```json
{
  "id": "665f1c2ab3c4d5e6f7a8b9c3",
  "title": "Yellow basil leaves",
  "createdAt": "2026-11-17T11:00:00Z",
  "updatedAt": "2026-11-17T11:00:00Z"
}
```

### API-CHT-02 List my conversations

`GET /chat/conversations`

List conversations, newest first.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** `page` (Page number), `limit` (Items per page)
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` Conversations (`ChatConversationList`)
- **Error responses:** 401, 429, 500
- **Business rules:** None
- **Database entities:** chat_conversations
- **Functional requirements:** FR-031 | **Use cases:** UC-13 | **Components:** CMP-11

Response example (`200`):

```json
{
  "data": [
    {
      "id": "665f1c2ab3c4d5e6f7a8b9c3",
      "title": "Yellow basil leaves",
      "createdAt": "2026-11-17T11:00:00Z",
      "updatedAt": "2026-11-17T11:00:00Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

### API-CHT-03 Get a conversation

`GET /chat/conversations/{conversationId}`

Conversation with its messages in order.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `conversationId` (ID of the conversation)
- **Query parameters:** `page` (Page number), `limit` (Items per page)
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` Conversation (`ChatConversationDetail`)
- **Error responses:** 401, 404, 429, 500
- **Business rules:** None
- **Database entities:** chat_conversations, chat_messages
- **Functional requirements:** FR-031 | **Use cases:** UC-13 | **Components:** CMP-11

Response example (`200`):

```json
{
  "conversation": {
    "id": "665f1c2ab3c4d5e6f7a8b9c3",
    "title": "Yellow basil leaves",
    "createdAt": "2026-11-17T11:00:00Z",
    "updatedAt": "2026-11-17T11:00:00Z"
  },
  "messages": [
    {
      "id": "665f1c2ab3c4d5e6f7a8b9d7",
      "conversationId": "665f1c2ab3c4d5e6f7a8b9c3",
      "role": "user",
      "content": "Why are my basil leaves turning yellow?",
      "citations": [],
      "createdAt": "2026-11-17T11:01:00Z"
    },
    {
      "id": "665f1c2ab3c4d5e6f7a8b9d8",
      "conversationId": "665f1c2ab3c4d5e6f7a8b9c3",
      "role": "assistant",
      "content": "Yellow leaves on basil are often caused by overwatering or low light. Check that the pot drains and the plant gets about 6 hours of light. See the sources below.",
      "citations": [
        {
          "articleId": "665f1c2ab3c4d5e6f7a8b9d4",
          "title": "Growing basil indoors",
          "chunkIndex": 3
        }
      ],
      "createdAt": "2026-11-17T11:01:04Z"
    }
  ],
  "meta": { "page": 1, "limit": 50, "total": 2, "totalPages": 1 }
}
```

### API-CHT-04 Send a message

`POST /chat/conversations/{conversationId}/messages`

Ask a question and receive a grounded answer with sources.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `conversationId` (ID of the conversation)
- **Query parameters:** None
- **Headers:** `Authorization`, `Content-Type: application/json`
- **Request body:** `ChatMessageRequest` (JSON)
- **Validation:** content 1 to 2000 characters
- **Success:** `201` Answer (`ChatMessageResponse`)
- **Error responses:** 400, 401, 404, 429, 500, 502, 503, 504
- **Business rules:** The API adds the user's registered plants and recent history as context (SD-04); The AI Service retrieves top-k knowledge chunks and calls the LLM; answers use the retrieved sources only; If nothing relevant is found the assistant says it is not sure and asks for a photo or detail (grounded is false); If the LLM fails or times out the API returns 503 or 504 and stores no assistant message (assumption); Question and answer are stored
- **Database entities:** chat_messages, chat_conversations, user_plants, knowledge_chunks
- **Functional requirements:** FR-027, FR-028, FR-029, FR-030, FR-031 | **Use cases:** UC-13 | **Components:** CMP-11, CMP-14, CMP-18

Request example:

```json
{
  "content": "Why are my basil leaves turning yellow?"
}
```

Response example (`201`):

```json
{
  "userMessage": {
    "id": "665f1c2ab3c4d5e6f7a8b9d7",
    "conversationId": "665f1c2ab3c4d5e6f7a8b9c3",
    "role": "user",
    "content": "Why are my basil leaves turning yellow?",
    "citations": [],
    "createdAt": "2026-11-17T11:01:00Z"
  },
  "assistantMessage": {
    "id": "665f1c2ab3c4d5e6f7a8b9d8",
    "conversationId": "665f1c2ab3c4d5e6f7a8b9c3",
    "role": "assistant",
    "content": "Yellow leaves on basil are often caused by overwatering or low light. Check that the pot drains and the plant gets about 6 hours of light. See the sources below.",
    "citations": [
      { "articleId": "665f1c2ab3c4d5e6f7a8b9d4", "title": "Growing basil indoors", "chunkIndex": 3 }
    ],
    "createdAt": "2026-11-17T11:01:04Z"
  },
  "grounded": true
}
```

## Growth

### API-GRW-01 List growth records

`GET /user-plants/{userPlantId}/growth`

Photo timeline and growth history of a plant.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `userPlantId` (ID of the user plant)
- **Query parameters:** `page` (Page number), `limit` (Items per page)
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` Growth records (`GrowthRecordList`)
- **Error responses:** 401, 404, 429, 500
- **Business rules:** None
- **Database entities:** growth_records
- **Functional requirements:** FR-033, FR-035 | **Use cases:** UC-14 | **Components:** CMP-07

Response example (`200`):

```json
{
  "data": [
    {
      "id": "665f1c2ab3c4d5e6f7a8b9b8",
      "userPlantId": "665f1c2ab3c4d5e6f7a8b9e1",
      "recordedAt": "2026-11-24T08:00:00Z",
      "stage": "seedling",
      "photoUrl": "/api/v1/media/f_8c2d41a9e7",
      "note": "First true leaves"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

### API-GRW-02 Add a growth record

`POST /user-plants/{userPlantId}/growth`

Add a photo, note or growth stage.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `userPlantId` (ID of the user plant)
- **Query parameters:** None
- **Headers:** `Authorization`, `Content-Type: multipart/form-data`
- **Request body:** `GrowthCreate` (multipart)
- **Validation:** At least one of photo, stage or note; photo: jpeg, png or webp, max 5 MB (proposed limit); note max 500 characters
- **Success:** `201` Record created (`GrowthCreated`)
- **Error responses:** 400, 401, 404, 413, 415, 429, 500
- **Business rules:** Updates the plant growth stage when stage is sent; Recomputes the stage-based harvest estimate (image comparison is optional and not included); Photo is stored on the local volume; only the path is stored
- **Database entities:** growth_records, user_plants
- **Functional requirements:** FR-032, FR-033, FR-035, FR-036 | **Use cases:** UC-14 | **Components:** CMP-07, CMP-22

Request example:

```json
{
  "photo": "(binary jpeg)",
  "stage": "seedling",
  "note": "First true leaves"
}
```

Response example (`201`):

```json
{
  "record": {
    "id": "665f1c2ab3c4d5e6f7a8b9b8",
    "userPlantId": "665f1c2ab3c4d5e6f7a8b9e1",
    "recordedAt": "2026-11-24T08:00:00Z",
    "stage": "seedling",
    "photoUrl": "/api/v1/media/f_8c2d41a9e7",
    "note": "First true leaves"
  },
  "plant": {
    "currentStage": "seedling",
    "harvestEstimateDate": "2027-01-24"
  }
}
```

### API-GRW-03 List care log

`GET /user-plants/{userPlantId}/care-logs`

Care history of a plant.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `userPlantId` (ID of the user plant)
- **Query parameters:** `page` (Page number), `limit` (Items per page)
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` Care log (`CareLogList`)
- **Error responses:** 401, 404, 429, 500
- **Business rules:** None
- **Database entities:** care_logs
- **Functional requirements:** FR-034 | **Use cases:** UC-14 | **Components:** CMP-07

Response example (`200`):

```json
{
  "data": [
    {
      "id": "665f1c2ab3c4d5e6f7a8b9a2",
      "careTaskId": "665f1c2ab3c4d5e6f7a8b9a1",
      "doneAt": "2026-11-18T07:20:00Z",
      "feedback": "Soil was still wet"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```
