# Changelog

## 1.1.0 (2026-12-20)

### Fixed (these were stopping the app)

- **The server ignored `PORT`.** `server.js` read `env.PORT`, but the config exports `port`, so it always listened on 3000. It now uses the port Render gives it (tested by starting the real server).
- **Rate limits were shared by all users behind Render.** The app now trusts one proxy hop (`TRUST_PROXY=1`), so each client has its own 10 sign-in tries per 15 minutes. If everyone is still counted together, set `TRUST_PROXY=2`.
- **`PATCH /profile` dropped `governorate` and `language`.** They were removed from the user model but not from the service. The profile now has real fields (`governorate`, `city`, `language`, `userType`, `lat`, `lng`) and they are saved. `null` clears the optional ones.
- **Errors without a code.** Every error now has `code`. Database errors (a bad id, a failed validation) are `422`/`404` instead of `500`.
- **A refresh token could be used twice** by two parallel requests. Refresh is now one atomic step.
- **`.env.example` contained real credentials**, and they are in the git history (see Before you deploy).
- `new password must differ from the current one` is now enforced, as the docs said.
- The password limit now counts **bytes** (bcrypt reads 72 bytes; an Arabic letter is 2), so long Arabic passwords are refused instead of being cut silently.
- CORS honours `CORS_ORIGINS` (it was read and ignored). Empty still means any origin.

### New

- Sign-in with **phone + SMS code**, **Google** and **guest**, and guest **upgrade** (same user id). `POST /auth/otp/request`, `/auth/otp/verify`, `/auth/google`, `/auth/guest`, `/auth/guest/upgrade`.
- `Accept-Language: ar | en` for all messages and catalog names (Arabic by default).
- Plant catalog, places, my plants, today's care and the task actions (complete, undo, snooze, skip, soil-wet): `/plants`, `/places`, `/user-plants`, `/care/today`, `/care-tasks/...`. See `API_Documentation.md`.
- `/me` is the same as `/profile`. `GET/PUT /profile/reminders` (stored).
- Deleting an account now deletes **all** the user's data (places, plants, tasks, logs, sessions).
- `tests/` (175 tests against a real MongoDB), `.prettierrc`, the husky pre-commit hook, `redocly.yaml` (so `npm run docs:lint` works), `.nvmrc`, `npm run seed`, `npm run sync-indexes`.
- Planned endpoints answer `501 not_implemented` at their documented paths (`/recommendations`, `/detections`, `/chat/...`, `/user-plants/{id}/growth`, `/care-plan`, `/care-logs`, `/care-tasks`) instead of `404`.

### Changed: what the app must update

| Before                                                                      | Now                                                                                                                                                                                                                                    |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Error body `{ error: { message, details? } }`, message in English           | `{ error: { code, message, details } }`. `details` is always an array of `{ field, code, message }`. `message` follows `Accept-Language` and is **Arabic when the header is missing**, so send the header. Check `code`, not the text. |
| `user` in auth answers: `id, name, email, profile`                          | `id, name, email, phone, isGuest, avatarUrl, role, governorate, city, language, userType, lat, lng, createdAt`. The free-form `profile` object is gone, and register no longer accepts it.                                             |
| Auth answers `{ user, accessToken, refreshToken }`                          | adds `tokenType` and `expiresIn` (seconds). `/auth/refresh` adds them too.                                                                                                                                                             |
| `GET /profile` returned `id, name, email, governorate, language, createdAt` | the same user object as above (a superset)                                                                                                                                                                                             |
| `DELETE /profile` always needed `password`                                  | only for accounts that have a password                                                                                                                                                                                                 |
| `POST /auth/logout` needed `refreshToken`                                   | optional (see API-AUTH-04)                                                                                                                                                                                                             |
| Unknown route `404` with a free text message                                | `404 route_not_found`                                                                                                                                                                                                                  |
| `429` free text                                                             | `429 rate_limited`                                                                                                                                                                                                                     |

### Before you deploy

1. **Rotate the secrets.** The Atlas database password and the JWT secret that were in `.env.example` are in the git history on `origin/main` (first commit, 2026-12-12). Deleting them from the file does not remove them. In Atlas: change the database user's password and check the IP access list. In Render: set a new `JWT_ACCESS_SECRET` (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`). Changing the JWT secret signs everyone out once. Do the same on every other place the old values were used.
2. Set the environment variables listed in `.env.example` on Render: `MONGODB_URI`, `JWT_ACCESS_SECRET`, `GOOGLE_CLIENT_IDS`, and for development `OTP_TEST_PHONES` (for example `+201000000000`, code `123456`). Remove `OTP_TEST_PHONES` before launch. Set `SMS_PROVIDER=twilio` and the `TWILIO_*` values when an SMS provider is chosen (the Twilio call has not been tried against the real service).
3. Deploy. On start the server syncs the indexes (this drops the old unique index on `email` so users without an email can exist) and adds the four catalog plants. Existing email accounts keep working. `npm run sync-indexes` does the same by hand.
4. Optional: `CORS_ORIGINS` with the website addresses that may call the API from a browser.

### Not built yet

Apple sign-in, `/config`, `/events`, `/weather`, plant suggestions, disease detection, chat, growth photos, harvest, the library, the week view, push notifications (FCM), image uploads. See `CONTRACT_STATUS.md`.

## 1.0.1

First version: email register and login, refresh, logout, change password, profile; stubs for the other modules.
