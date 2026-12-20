# Contract status

Every endpoint of the Flutter team's contract (`contract.md`, with `backend-plants-care.md` on top) and where it stands after backend 1.1.0 (2026-12-20).

**LIVE** = built, tested, in `openapi.yaml`. **DIFFERENT** = built, but the path or shape differs from the contract (what differs is in the last column). **PLANNED** = designed in `API_Documentation.md`, answers `501 not_implemented`. **NOT BUILT** = no design or code yet.

## Decisions taken on 2026-12-20

| Topic          | Decision                                                                                                                                                                                                                                             |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign-in        | Keep email + password, and add phone OTP, Google and guest. Apple is not built.                                                                                                                                                                      |
| Errors         | The contract's shape `{ error: { code, message, details } }`. `message` is translated. `details` is an **array** of `{ field, code, message }` (the contract drew an object; the Flutter team's later file and the validation library use an array). |
| Language       | The contract's `Accept-Language: ar \| en`; Arabic by default and as the fallback for a text with no English.                                                                                                                                        |
| Names          | `camelCase` (the 12-18 note). Lists are `{ data, meta }`.                                                                                                                                                                                            |
| Dates          | UTC ISO strings with `Z` for moments (valid ISO 8601 with a time zone); `YYYY-MM-DD` Cairo days for calendar days.                                                                                                                                   |
| Paths          | `/user-plants`, `/care/today`, `/care-tasks/...` (the backend's names, as the 12-18 note says). `/profile` is also served as `/me`.                                                                                                                  |
| Delete account | `DELETE /me` needs no body for guest, phone and Google accounts. Accounts with a password must send it, so a stolen access token cannot delete the account.                                                                                          |

## Auth and account (contract section 1 and 7)

| Contract                                 | Status    | Backend                                                                                                                                                                                            |
| ---------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /auth/otp/request`                 | LIVE      | same                                                                                                                                                                                               |
| `POST /auth/otp/verify`                  | LIVE      | same; answer adds `isNewUser`                                                                                                                                                                      |
| `POST /auth/google` `{id_token}`         | DIFFERENT | `{ "idToken" }`                                                                                                                                                                                    |
| `POST /auth/apple`                       | NOT BUILT | Not requested. If the iOS app offers Google, App Store review will probably ask for Sign in with Apple.                                                                                            |
| `POST /auth/guest`                       | LIVE      | `201`                                                                                                                                                                                              |
| `POST /auth/refresh` `{refresh_token}`   | DIFFERENT | `{ "refreshToken" }`; answer has `expiresIn` (900 s, not 3600)                                                                                                                                     |
| `POST /auth/logout` → 204                | LIVE      | body `refreshToken` optional; without it a valid access token ends every session                                                                                                                   |
| `POST /auth/guest/upgrade`               | LIVE      | `{ email, password, name? }` or `{ phone, code }` or `{ idToken }`                                                                                                                                 |
| `GET /me`, `PATCH /me`                   | LIVE      | `name`, `city`, `governorate`, `language`, `userType`, `lat`, `lng`; user object is `id, name, email, phone, isGuest, avatarUrl, role, governorate, city, language, userType, lat, lng, createdAt` |
| `GET /me/reminders`, `PUT /me/reminders` | LIVE      | camelCase `seasonTips`; settings are stored, sending pushes and registering a device token (FCM) are not built                                                                                     |
| `DELETE /me`                             | DIFFERENT | see Decisions                                                                                                                                                                                      |
| `GET /config`                            | NOT BUILT | feature flags and `min_app_version`                                                                                                                                                                |
| `POST /events`                           | NOT BUILT | analytics                                                                                                                                                                                          |

## Places and plants (contract section 2, replaced by `backend-plants-care.md`)

| Contract                                          | Status    | Backend                                                                                                                                                                                               |
| ------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /places`                                     | LIVE      | `{ data: [{ id, kind }] }`. `sun`, label and holder were dropped (the 12-18 file only needs id and kind).                                                                                             |
| `POST /places`                                    | LIVE      | `{ kind }`                                                                                                                                                                                            |
| `GET /plants?place_id=`                           | DIFFERENT | `GET /user-plants` (no `place_id` filter yet)                                                                                                                                                         |
| `POST /plants`                                    | DIFFERENT | `POST /user-plants` with `plantId` (catalog id), `placeId`, `potSize`, `startedAs`, `nickname`, `plantingDate`. No `"species": "other"` / `custom_name` and no `count`: only the four catalog plants. |
| `GET/PATCH/DELETE /plants/{id}`                   | DIFFERENT | `/user-plants/{id}`. Delete is a real delete (with its tasks and logs), not an `ended: harvested\|died` archive.                                                                                      |
| plant catalog                                     | LIVE      | `GET /plants`, `GET /plants/{id}`: `code`, localized `name`, `wateringIntervalDays`, `sunHoursMin`, `harvestDays`, `bestMonths`, `minPotSize`                                                         |
| `POST /plants/suggest`                            | PLANNED   | `POST /recommendations`. Its input (`spaceType`, `lightHours`, `temperatureRange`) does not match the app's three questions (place, sun, experience, month); to be agreed with the AI team.           |
| `GET /plants/{id}/history`                        | PLANNED   | `GET /user-plants/{id}/care-logs`                                                                                                                                                                     |
| `POST/GET /plants/{id}/photos`                    | PLANNED   | `/user-plants/{id}/growth`                                                                                                                                                                            |
| `POST /plants/{id}/harvest`                       | NOT BUILT |                                                                                                                                                                                                       |
| `GET /plants/{id}/analysis`, `/analysis/feedback` | NOT BUILT | not in the design yet                                                                                                                                                                                 |
| `GET /library`, `GET /library/{species}`          | NOT BUILT | the design has `/knowledge/*` (articles, diseases), not specified yet                                                                                                                                 |

## Daily tasks (contract section 3, replaced by `backend-plants-care.md`)

| Contract                            | Status    | Backend                                                                                                                     |
| ----------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------- |
| `GET /tasks?date=`                  | DIFFERENT | `GET /care/today`. Today only, no `place_id` filter. Tasks carry **codes** (`type`, `reason`, `bestTime`), not Arabic text. |
| `POST /tasks/{id}/done`             | DIFFERENT | `POST /care-tasks/{id}/complete`                                                                                            |
| `POST /tasks/{id}/snooze` `{until}` | DIFFERENT | `PATCH /care-tasks/{id}` `{ snoozedUntil }` (later today)                                                                   |
| `POST /tasks/{id}/postpone` `{to}`  | DIFFERENT | use snooze; the app picks the time                                                                                          |
| `POST /tasks/{id}/undo`             | LIVE      | `POST /care-tasks/{id}/undo` (same day only)                                                                                |
| `POST /tasks/{id}/skip`             | LIVE      | `POST /care-tasks/{id}/skip` (watering is never optional, so `409 task_not_skippable`)                                      |
| `POST /tasks/{id}/soil_wet`         | DIFFERENT | `POST /care-tasks/{id}/soil-wet`                                                                                            |
| `GET /tasks/week`                   | NOT BUILT |                                                                                                                             |
| `POST /tasks/groups/{group}/done`   | NOT BUILT |                                                                                                                             |

## Scan, Grot, weather (contract sections 4 to 6)

| Contract                                                       | Status    | Backend                                                                                                                                                                                                 |
| -------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /scan/identify`                                          | NOT BUILT | plant identification from a photo is not in the design (INT-02 only detects disease)                                                                                                                    |
| `POST /scan/diagnose`, `GET /scans`                            | PLANNED   | `POST /detections`, `GET /detections`. The design asks guided questions when confidence is low; the contract says "take another photo". To be agreed.                                                   |
| `GET /diseases/seasonal`                                       | NOT BUILT |                                                                                                                                                                                                         |
| `POST /grot/messages`, `GET /grot/conversations/{id}/messages` | PLANNED   | `/chat/conversations/...`. The design creates the conversation first and sends `{ content }`; the contract sends `{ text, context }` in one call and expects `suggestions` and `actions`. To be agreed. |
| `GET /weather`                                                 | NOT BUILT | the weather is inside `GET /care/today` (`weather: { maxC, rainMm }`)                                                                                                                                   |
