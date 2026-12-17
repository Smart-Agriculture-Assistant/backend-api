# Smart Agriculture Assistant API Documentation

Version 1.0.1. Base URL: `https://backend-api-qu53.onrender.com/api/v1` (replace the host).

**Status legend:** endpoints without a flag come from the approved Phase 1 design. *Proposed* and *Assumption* are not in the proposal deck. Rate limits, file limits and token lifetimes are proposed defaults, not measured values.

## Conventions

- JSON over HTTPS, camelCase, ObjectId strings, ISO 8601 dates.
- Header `Authorization: Bearer <accessToken>` on protected routes; `Content-Type: application/json` (or `multipart/form-data` for uploads).
- Lists: `?page=1&limit=20`, response `{ "data": [...], "meta": { page, limit, total, totalPages } }`.
- Errors: `{ "error": { "code", "message", "requestId", "details": [] } }`.

## Endpoint index

| ID | Method | URL | Name | Auth | Completed |
|---|---|---|---|---|---|
| API-AUTH-01 | POST | `/auth/register` | Register | public | ✅ |
| API-AUTH-02 | POST | `/auth/login` | Log in | public | ✅ |
| API-AUTH-03 | POST | `/auth/refresh` | Refresh tokens | public | ✅ |
| API-AUTH-04 | POST | `/auth/logout` | Log out | user | ✅ |
| API-AUTH-05 | POST | `/auth/change-password` | Change password | user | ✅ |
| API-USR-01 | GET | `/profile` | Get my profile | user | ✅ |
| API-USR-02 | PATCH | `/profile` | Update my profile | user | ✅ |
| API-USR-03 | DELETE | `/profile` | Delete my account | user | ✅ |
| API-PLT-01 | GET | `/plants` | List catalog plants | user | |
| API-PLT-02 | GET | `/plants/{plantId}` | Get catalog plant | user | |
| API-PLT-03 | GET | `/user-plants` | List my plants | user | |
| API-PLT-04 | POST | `/user-plants` | Add a plant to My Plants | user | |
| API-PLT-05 | GET | `/user-plants/{userPlantId}` | Get my plant | user | |
| API-PLT-06 | PATCH | `/user-plants/{userPlantId}` | Update my plant | user | |
| API-PLT-07 | DELETE | `/user-plants/{userPlantId}` | Remove my plant | user | |
| API-REC-01 | POST | `/recommendations` | Get plant recommendations | user | |
| API-REC-02 | GET | `/recommendations` | List my recommendations | user | |
| API-REC-03 | GET | `/recommendations/{recommendationId}` | Get a recommendation | user | |
| API-CAR-01 | GET | `/user-plants/{userPlantId}/care-plan` | Get care plan | user | |
| API-CAR-02 | POST | `/user-plants/{userPlantId}/care-plan/regenerate` | Regenerate care plan | user | |
| API-CAR-03 | GET | `/care-tasks` | List care tasks | user | |
| API-CAR-04 | GET | `/care/today` | Get today's care | user | |
| API-CAR-05 | PATCH | `/care-tasks/{taskId}` | Snooze a task | user | |
| API-CAR-06 | POST | `/care-tasks/{taskId}/complete` | Complete a task | user | |
| API-DIS-01 | POST | `/detections` | Detect plant disease | user | |
| API-DIS-02 | POST | `/detections/{detectionId}/answers` | Submit questionnaire answers | user | |
| API-DIS-03 | GET | `/detections` | List my detections | user | |
| API-DIS-04 | GET | `/detections/{detectionId}` | Get a detection | user | |
| API-CHT-01 | POST | `/chat/conversations` | Create a conversation | user | |
| API-CHT-02 | GET | `/chat/conversations` | List my conversations | user | |
| API-CHT-03 | GET | `/chat/conversations/{conversationId}` | Get a conversation | user | |
| API-CHT-04 | POST | `/chat/conversations/{conversationId}/messages` | Send a message | user | |
| API-GRW-01 | GET | `/user-plants/{userPlantId}/growth` | List growth records | user | |
| API-GRW-02 | POST | `/user-plants/{userPlantId}/growth` | Add a growth record | user | |
| API-GRW-03 | GET | `/user-plants/{userPlantId}/care-logs` | List care log | user | |
| API-KNW-01 | GET | `/knowledge/articles` | List articles | public | |
| API-KNW-02 | GET | `/knowledge/articles/{articleId}` | Get an article | public | |
| API-KNW-03 | GET | `/knowledge/diseases` | List diseases | public | |
| API-KNW-04 | GET | `/knowledge/diseases/{diseaseId}` | Get a disease | public | |
| API-NTF-01 | GET | `/notifications` | List notifications | user | |
| API-NTF-02 | PATCH | `/notifications/{notificationId}/read` | Mark notification as read | user | |
| API-ADM-01 | POST | `/admin/articles` | Create an article | admin | |
| API-ADM-02 | PATCH | `/admin/articles/{articleId}` | Update an article | admin | |
| API-ADM-03 | DELETE | `/admin/articles/{articleId}` | Delete an article | admin | |
| API-ADM-04 | POST | `/admin/articles/{articleId}/publish` | Publish an article | admin | |
| API-ADM-05 | POST | `/admin/articles/{articleId}/unpublish` | Unpublish an article | admin | |
| API-ADM-06 | POST | `/admin/diseases` | Create a disease entry | admin | |
| API-ADM-07 | PATCH | `/admin/diseases/{diseaseId}` | Update a disease entry | admin | |
| API-ADM-08 | DELETE | `/admin/diseases/{diseaseId}` | Delete a disease entry | admin | |
| API-ADM-09 | POST | `/admin/plants` | Create a catalog plant | admin | |
| API-ADM-10 | PATCH | `/admin/plants/{plantId}` | Update a catalog plant | admin | |
| API-ADM-11 | DELETE | `/admin/plants/{plantId}` | Deactivate a catalog plant | admin | |
| INT-01 | POST | `/internal/v1/recommend` | Recommend plants | service | |
| INT-02 | POST | `/internal/v1/detect` | Detect disease | service | |
| INT-03 | POST | `/internal/v1/chat` | Answer a question with RAG | service | |
| INT-04 | POST | `/internal/v1/index` | Index an article | service | |
| INT-05 | DELETE | `/internal/v1/index/{articleId}` | Remove an article from the index | service | |
| INT-06 | GET | `/internal/v1/health` | Health check | service | |

## Auth

### API-AUTH-01 Register
`POST /auth/register`

Create a user account and sign the user in.

- **Authentication / role:** None (public)
- **Path parameters:** None
- **Query parameters:** None
- **Headers:** `Content-Type: application/json`
- **Request body:** `RegisterRequest` (JSON)
- **Validation:** email is a valid address, max 254 characters; password 8 to 72 characters; displayName 1 to 60 characters
- **Success:** `201` Account created (`AuthResponse`)
- **Error responses:** 400, 409, 429, 500
- **Business rules:** Email must be unique (case-insensitive); Password is hashed with bcrypt before storage; New users get the role user
- **Database entities:** users, refresh_tokens
- **Functional requirements:** FR-001, FR-002 | **Use cases:** UC-01 | **Components:** CMP-04, CMP-05, CMP-06

Request example:
```json
{
  "email": "sara@example.com",
  "password": "S3cure-pass!",
  "displayName": "Sara",
  "profile": {}
}
```

Response example (`201`):
```json
{
  "user": {
    "id": "665f1c2ab3c4d5e6f7a8b9c0",
    "email": "sara@example.com",
    "displayName": "Sara",
    "role": "user",
    "profile": {
      "experience": "beginner",
      "city": "Giza",
      "lat": 30.0131,
      "lon": 31.2089,
      "defaultSpace": "balcony"
    },
    "createdAt": "2026-11-17T09:00:00Z"
  },
  "tokens": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "rt_4f9c1d7a...",
    "tokenType": "Bearer",
    "expiresIn": 900
  }
}
```

### API-AUTH-02 Log in
`POST /auth/login`

Verify credentials and issue an access token and a refresh token.

- **Authentication / role:** None (public)
- **Path parameters:** None
- **Query parameters:** None
- **Headers:** `Content-Type: application/json`
- **Request body:** `LoginRequest` (JSON)
- **Validation:** email and password are required
- **Success:** `200` Signed in (`AuthResponse`)
- **Error responses:** 400, 401, 429, 500
- **Business rules:** Wrong email or password returns the same 401 message; Stricter rate limit applies to this route
- **Database entities:** users, refresh_tokens
- **Functional requirements:** FR-002 | **Use cases:** UC-02 | **Components:** CMP-05

Request example:
```json
{
  "email": "sara@example.com",
  "password": "S3cure-pass!"
}
```

Response example (`200`):
```json
{
  "user": {
    "id": "665f1c2ab3c4d5e6f7a8b9c0",
    "email": "sara@example.com",
    "displayName": "Sara",
    "role": "user",
    "profile": {
      "experience": "beginner",
      "city": "Giza",
      "lat": 30.0131,
      "lon": 31.2089,
      "defaultSpace": "balcony"
    },
    "createdAt": "2026-11-17T09:00:00Z"
  },
  "tokens": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "rt_4f9c1d7a...",
    "tokenType": "Bearer",
    "expiresIn": 900
  }
}
```

### API-AUTH-03 Refresh tokens
`POST /auth/refresh`  (Assumption)

Exchange a valid refresh token for a new access token and a new refresh token.

- **Authentication / role:** None (public)
- **Path parameters:** None
- **Query parameters:** None
- **Headers:** `Content-Type: application/json`
- **Request body:** `RefreshRequest` (JSON)
- **Validation:** refreshToken is required
- **Success:** `200` New token pair (`AuthTokens`)
- **Error responses:** 400, 401, 429, 500
- **Business rules:** Refresh tokens are single use: the old token is revoked when a new one is issued; Expired or revoked tokens return 401; Assumption A-11: refresh tokens are stored hashed in a new refresh_tokens collection
- **Database entities:** refresh_tokens, users
- **Functional requirements:** FR-002 | **Use cases:** UC-02 | **Components:** CMP-05

Request example:
```json
{
  "refreshToken": "rt_4f9c1d7a..."
}
```

Response example (`200`):
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "rt_4f9c1d7a...",
  "tokenType": "Bearer",
  "expiresIn": 900
}
```

### API-AUTH-04 Log out
`POST /auth/logout`

Revoke the refresh token so the session cannot be renewed.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** None
- **Headers:** `Authorization`, `Content-Type: application/json`
- **Request body:** `RefreshRequest` (JSON)
- **Validation:** refreshToken is required
- **Success:** `204` Logged out
- **Error responses:** 400, 401, 429, 500
- **Business rules:** The access token stays valid until it expires (short lifetime); clients discard it
- **Database entities:** refresh_tokens
- **Functional requirements:** FR-003 | **Use cases:** UC-02 | **Components:** CMP-05

Request example:
```json
{
  "refreshToken": "rt_4f9c1d7a..."
}
```

### API-AUTH-05 Change password
`POST /auth/change-password`  (Assumption)

Change the password of the signed-in user.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** None
- **Headers:** `Authorization`, `Content-Type: application/json`
- **Request body:** `ChangePasswordRequest` (JSON)
- **Validation:** newPassword 8 to 72 characters and different from currentPassword
- **Success:** `204` Password changed
- **Error responses:** 400, 401, 429, 500
- **Business rules:** Current password must match; All refresh tokens of the user are revoked after a change; Assumption A-12: forgot-password is out of scope
- **Database entities:** users, refresh_tokens
- **Functional requirements:** FR-004 | **Use cases:** UC-03 | **Components:** CMP-05

Request example:
```json
{
  "currentPassword": "S3cure-pass!",
  "newPassword": "An0ther-pass!"
}
```

## Users

### API-USR-01 Get my profile
`GET /profile`

Return the signed-in user and profile.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** None
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` Current user (`User`)
- **Error responses:** 401, 429, 500
- **Business rules:** Never returns the password hash
- **Database entities:** users
- **Functional requirements:** FR-004 | **Use cases:** UC-03 | **Components:** CMP-06

Response example (`200`):
```json
{
  "id": "665f1c2ab3c4d5e6f7a8b9c0",
  "email": "sara@example.com",
  "displayName": "Sara",
  "role": "user",
  "profile": {
    "experience": "beginner",
    "city": "Giza",
    "lat": 30.0131,
    "lon": 31.2089,
    "defaultSpace": "balcony"
  },
  "createdAt": "2026-11-17T09:00:00Z"
}
```

### API-USR-02 Update my profile
`PATCH /profile`

Update display name and profile fields.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** None
- **Headers:** `Authorization`, `Content-Type: application/json`
- **Request body:** `UserUpdate` (JSON)
- **Validation:** At least one field; lat -90 to 90, lon -180 to 180; displayName 1 to 60 characters
- **Success:** `200` Updated user (`User`)
- **Error responses:** 400, 401, 429, 500
- **Business rules:** Email and role cannot be changed here; Location is used for weather-based care adjustment
- **Database entities:** users
- **Functional requirements:** FR-004 | **Use cases:** UC-03 | **Components:** CMP-06

Request example:
```json
{
  "displayName": "Sara A.",
  "profile": {
    "city": "Giza",
    "lat": 30.0131,
    "lon": 31.2089,
    "experience": "beginner",
    "defaultSpace": "balcony"
  }
}
```

Response example (`200`):
```json
{
  "id": "665f1c2ab3c4d5e6f7a8b9c0",
  "email": "sara@example.com",
  "displayName": "Sara A.",
  "role": "user",
  "profile": {
    "experience": "beginner",
    "city": "Giza",
    "lat": 30.0131,
    "lon": 31.2089,
    "defaultSpace": "balcony"
  },
  "createdAt": "2026-11-17T09:00:00Z"
}
```

### API-USR-03 Delete my account
`DELETE /profile`  (Proposed)

Delete the account and personal data on request.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** None
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `204` Account deleted
- **Error responses:** 401, 429, 500
- **Business rules:** Removes the user, plants, care plans, tasks, logs, detections and images, growth records, chats, notifications and tokens; Assumption A-02: deletion is permanent
- **Database entities:** users, user_plants, care_plans, care_tasks, care_logs, disease_detections, growth_records, chat_conversations, chat_messages, notifications, refresh_tokens
- **Functional requirements:** FR-006 | **Use cases:** UC-04 | **Components:** CMP-06

## Plants

### API-PLT-01 List catalog plants
`GET /plants`

Browse the plant catalog.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** `page` (Page number), `limit` (Items per page), `category` (Filter by category), `difficulty` (Filter by difficulty), `search` (Search by name)
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` Plants (`PlantList`)
- **Error responses:** 401, 429, 500
- **Business rules:** Only active plants are returned to non-admin users
- **Database entities:** plants
- **Functional requirements:** FR-011 | **Use cases:** UC-05 | **Components:** CMP-07

Response example (`200`):
```json
{
  "data": [
    {
      "id": "665f1c2ab3c4d5e6f7a8b9d1",
      "name": "Basil",
      "category": "herb",
      "difficulty": "easy",
      "durationDays": 75,
      "requirements": {
        "light": "full sun, 6 hours",
        "temperature": "18-30 C",
        "humidity": "medium",
        "soil": "well drained",
        "space": "pot 20 cm"
      },
      "careTemplate": {
        "wateringIntervalDays": 3,
        "fertiliser": "every 4 weeks",
        "pruning": "pinch tips weekly"
      },
      "growthStages": [
        { "name": "seedling", "durationDays": 14 },
        { "name": "vegetative", "durationDays": 35 },
        { "name": "harvest", "durationDays": 26 }
      ],
      "isActive": true
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

### API-PLT-02 Get catalog plant
`GET /plants/{plantId}`

Return one plant with requirements and care template.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `plantId` (ID of the catalog plant)
- **Query parameters:** None
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` Plant (`Plant`)
- **Error responses:** 401, 404, 429, 500
- **Business rules:** None
- **Database entities:** plants
- **Functional requirements:** FR-011 | **Use cases:** UC-05 | **Components:** CMP-07

Response example (`200`):
```json
{
  "id": "665f1c2ab3c4d5e6f7a8b9d1",
  "name": "Basil",
  "category": "herb",
  "difficulty": "easy",
  "durationDays": 75,
  "requirements": {
    "light": "full sun, 6 hours",
    "temperature": "18-30 C",
    "humidity": "medium",
    "soil": "well drained",
    "space": "pot 20 cm"
  },
  "careTemplate": {
    "wateringIntervalDays": 3,
    "fertiliser": "every 4 weeks",
    "pruning": "pinch tips weekly"
  },
  "growthStages": [
    { "name": "seedling", "durationDays": 14 },
    { "name": "vegetative", "durationDays": 35 },
    { "name": "harvest", "durationDays": 26 }
  ],
  "isActive": true
}
```

### API-PLT-03 List my plants
`GET /user-plants`

List the signed-in user's plants.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** `page` (Page number), `limit` (Items per page)
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` My plants (`UserPlantList`)
- **Error responses:** 401, 429, 500
- **Business rules:** Returns only the caller's plants
- **Database entities:** user_plants, plants
- **Functional requirements:** FR-032 | **Use cases:** UC-06 | **Components:** CMP-07

Response example (`200`):
```json
{
  "data": [
    {
      "id": "665f1c2ab3c4d5e6f7a8b9e1",
      "plantId": "665f1c2ab3c4d5e6f7a8b9d1",
      "plant": {
        "id": "665f1c2ab3c4d5e6f7a8b9d1",
        "name": "Basil",
        "category": "herb",
        "difficulty": "easy"
      },
      "nickname": "Kitchen basil",
      "plantingDate": "2026-11-10",
      "potType": "clay pot 20 cm",
      "spaceType": "balcony",
      "currentStage": "seedling",
      "harvestEstimateDate": "2027-01-24",
      "createdAt": "2026-11-17T09:05:00Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

### API-PLT-04 Add a plant to My Plants
`POST /user-plants`

Add a plant, for example from a recommendation, and create its care plan.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** None
- **Headers:** `Authorization`, `Content-Type: application/json`
- **Request body:** `UserPlantCreate` (JSON)
- **Validation:** plantId must exist and be active; plantingDate is a valid date, not more than 1 year in the past or future (assumption)
- **Success:** `201` Plant added with care plan (`UserPlantCreated`)
- **Error responses:** 400, 401, 404, 429, 500
- **Business rules:** Creates the care plan and care tasks and schedules reminders (UC-06 includes UC-07); If weather is unavailable the plan is created unadjusted and weatherAdjusted is false; Sets the first growth stage from the catalog template
- **Database entities:** user_plants, care_plans, care_tasks
- **Functional requirements:** FR-012, FR-032, FR-020, FR-024 | **Use cases:** UC-06, UC-07 | **Components:** CMP-07, CMP-09

Request example:
```json
{
  "plantId": "665f1c2ab3c4d5e6f7a8b9d1",
  "nickname": "Kitchen basil",
  "plantingDate": "2026-11-10",
  "potType": "clay pot 20 cm",
  "spaceType": "balcony"
}
```

Response example (`201`):
```json
{
  "userPlant": {
    "id": "665f1c2ab3c4d5e6f7a8b9e1",
    "plantId": "665f1c2ab3c4d5e6f7a8b9d1",
    "plant": {
      "id": "665f1c2ab3c4d5e6f7a8b9d1",
      "name": "Basil",
      "category": "herb",
      "difficulty": "easy"
    },
    "nickname": "Kitchen basil",
    "plantingDate": "2026-11-10",
    "potType": "clay pot 20 cm",
    "spaceType": "balcony",
    "currentStage": "seedling",
    "harvestEstimateDate": "2027-01-24",
    "createdAt": "2026-11-17T09:05:00Z"
  },
  "carePlan": {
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
}
```

### API-PLT-05 Get my plant
`GET /user-plants/{userPlantId}`

Return one of the user's plants.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `userPlantId` (ID of the user plant)
- **Query parameters:** None
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` My plant (`UserPlant`)
- **Error responses:** 401, 404, 429, 500
- **Business rules:** Other users' plants return 404
- **Database entities:** user_plants
- **Functional requirements:** FR-032 | **Use cases:** UC-06 | **Components:** CMP-07

Response example (`200`):
```json
{
  "id": "665f1c2ab3c4d5e6f7a8b9e1",
  "plantId": "665f1c2ab3c4d5e6f7a8b9d1",
  "plant": {
    "id": "665f1c2ab3c4d5e6f7a8b9d1",
    "name": "Basil",
    "category": "herb",
    "difficulty": "easy"
  },
  "nickname": "Kitchen basil",
  "plantingDate": "2026-11-10",
  "potType": "clay pot 20 cm",
  "spaceType": "balcony",
  "currentStage": "seedling",
  "harvestEstimateDate": "2027-01-24",
  "createdAt": "2026-11-17T09:05:00Z"
}
```

### API-PLT-06 Update my plant
`PATCH /user-plants/{userPlantId}`

Update nickname, planting date, pot, space or growth stage.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `userPlantId` (ID of the user plant)
- **Query parameters:** None
- **Headers:** `Authorization`, `Content-Type: application/json`
- **Request body:** `UserPlantUpdate` (JSON)
- **Validation:** At least one field
- **Success:** `200` Updated plant (`UserPlant`)
- **Error responses:** 400, 401, 404, 429, 500
- **Business rules:** Changing pot, space or planting date regenerates the care plan (version + 1)
- **Database entities:** user_plants, care_plans
- **Functional requirements:** FR-032, FR-035 | **Use cases:** UC-06 | **Components:** CMP-07, CMP-09

Request example:
```json
{
  "nickname": "Balcony basil",
  "potType": "plastic pot 25 cm"
}
```

Response example (`200`):
```json
{
  "id": "665f1c2ab3c4d5e6f7a8b9e1",
  "plantId": "665f1c2ab3c4d5e6f7a8b9d1",
  "plant": {
    "id": "665f1c2ab3c4d5e6f7a8b9d1",
    "name": "Basil",
    "category": "herb",
    "difficulty": "easy"
  },
  "nickname": "Balcony basil",
  "plantingDate": "2026-11-10",
  "potType": "plastic pot 25 cm",
  "spaceType": "balcony",
  "currentStage": "seedling",
  "harvestEstimateDate": "2027-01-24",
  "createdAt": "2026-11-17T09:05:00Z"
}
```

### API-PLT-07 Remove my plant
`DELETE /user-plants/{userPlantId}`  (Proposed)

Remove a plant and everything attached to it.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `userPlantId` (ID of the user plant)
- **Query parameters:** None
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `204` Plant removed
- **Error responses:** 401, 404, 429, 500
- **Business rules:** Deletes its care plan, tasks, logs, growth records, detections and images; Pending reminders are cancelled
- **Database entities:** user_plants, care_plans, care_tasks, care_logs, growth_records, disease_detections
- **Functional requirements:** FR-032 | **Use cases:** UC-06 | **Components:** CMP-07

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

## Care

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

### API-CAR-04 Get today's care
`GET /care/today`

Tasks due today with weather-based advice.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** None
- **Query parameters:** None
- **Headers:** `Authorization`, `Accept: application/json`
- **Request body:** None
- **Validation:** None beyond authentication
- **Success:** `200` Today's tasks (`TodayCare`)
- **Error responses:** 401, 429, 500
- **Business rules:** Uses the profile location and a cached forecast (SD-07); If weather is unavailable, tasks use base intervals and weatherAdjusted is false
- **Database entities:** care_tasks, user_plants, users
- **Functional requirements:** FR-021, FR-022 | **Use cases:** UC-07, UC-08 | **Components:** CMP-09, CMP-15

Response example (`200`):
```json
{
  "date": "2026-11-18",
  "weatherAdjusted": true,
  "tasks": [
    {
      "id": "665f1c2ab3c4d5e6f7a8b9a1",
      "carePlanId": "665f1c2ab3c4d5e6f7a8b9f1",
      "userPlantId": "665f1c2ab3c4d5e6f7a8b9e1",
      "type": "watering",
      "intervalDays": 3,
      "nextDueAt": "2026-11-18T07:00:00Z",
      "status": "pending",
      "snoozedUntil": null,
      "advice": "Rain expected this afternoon, skip watering the outdoor pot"
    }
  ]
}
```

### API-CAR-05 Snooze a task
`PATCH /care-tasks/{taskId}`  (Proposed)

Snooze a care task until a later time.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `taskId` (ID of the care task)
- **Query parameters:** None
- **Headers:** `Authorization`, `Content-Type: application/json`
- **Request body:** `SnoozeRequest` (JSON)
- **Validation:** snoozedUntil must be in the future
- **Success:** `200` Updated task (`CareTask`)
- **Error responses:** 400, 401, 404, 429, 500
- **Business rules:** Reminder is rescheduled for the new time
- **Database entities:** care_tasks
- **Functional requirements:** FR-026 | **Use cases:** UC-09 | **Components:** CMP-09

Request example:
```json
{
  "snoozedUntil": "2026-11-18T18:00:00Z"
}
```

Response example (`200`):
```json
{
  "id": "665f1c2ab3c4d5e6f7a8b9a1",
  "carePlanId": "665f1c2ab3c4d5e6f7a8b9f1",
  "userPlantId": "665f1c2ab3c4d5e6f7a8b9e1",
  "type": "watering",
  "intervalDays": 3,
  "nextDueAt": "2026-11-18T07:00:00Z",
  "status": "snoozed",
  "snoozedUntil": "2026-11-18T18:00:00Z"
}
```

### API-CAR-06 Complete a task
`POST /care-tasks/{taskId}/complete`

Mark a task done, record feedback and schedule the next one.

- **Authentication / role:** Bearer JWT, role user or admin, own data only
- **Path parameters:** `taskId` (ID of the care task)
- **Query parameters:** None
- **Headers:** `Authorization`, `Content-Type: application/json`
- **Request body:** `CompleteRequest` (JSON)
- **Validation:** feedback max 200, note max 500
- **Success:** `200` Task completed (`CompleteResponse`)
- **Error responses:** 400, 401, 404, 429, 500
- **Business rules:** Writes a care log entry; Feedback adapts the next interval; nextDueAt moves forward by the adapted interval
- **Database entities:** care_tasks, care_logs
- **Functional requirements:** FR-023, FR-026, FR-034 | **Use cases:** UC-09 | **Components:** CMP-09

Request example:
```json
{
  "feedback": "Soil was still wet",
  "note": "Skipped half of the water"
}
```

Response example (`200`):
```json
{
  "task": {
    "id": "665f1c2ab3c4d5e6f7a8b9a1",
    "carePlanId": "665f1c2ab3c4d5e6f7a8b9f1",
    "userPlantId": "665f1c2ab3c4d5e6f7a8b9e1",
    "type": "watering",
    "intervalDays": 3,
    "nextDueAt": "2026-11-22T07:00:00Z",
    "status": "pending",
    "snoozedUntil": null
  },
  "log": {
    "id": "665f1c2ab3c4d5e6f7a8b9a2",
    "careTaskId": "665f1c2ab3c4d5e6f7a8b9a1",
    "userPlantId": "665f1c2ab3c4d5e6f7a8b9e1",
    "doneAt": "2026-11-18T07:20:00Z",
    "feedback": "Soil was still wet",
    "note": "Skipped half of the water"
  }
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
  "alternatives": [
    { "label": "Tomato___Early_blight", "confidence": 0.06, "diseaseId": null }
  ],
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
`POST /detections/{detectionId}/answers`  (Assumption)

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
  "alternatives": [
    { "label": "Tomato___Early_blight", "confidence": 0.06, "diseaseId": null }
  ],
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
        { "articleId": "665f1c2ab3c4d5e6f7a8b9d4", "title": "Growing basil indoors", "chunkIndex": 3 }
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