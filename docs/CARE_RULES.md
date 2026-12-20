# Care rules: when does a plant need water

These are the rules of `src/modules/care/care.rules.js`, written by the Flutter team in `backend-plants-care.md` and used by the app too. The numbers are planning values, not researched crop data. All dates are calendar days in `Africa/Cairo`.

## Step A: days between waterings

Start with the plant's `wateringIntervalDays` (from the catalog), then apply in this order:

| Condition                                 | Change                |
| ----------------------------------------- | --------------------- |
| stage is `flowering` or `fruiting`        | × 0.75                |
| pot is `small` / `medium` / `large`       | × 0.75 / × 1 / × 1.25 |
| place is `roof`                           | × 0.75                |
| month is 12, 1 or 2                       | × 1.5                 |
| month is 6, 7 or 8                        | × 0.75                |
| "soil is still wet" taps, counted up to 4 | + 0.5 for each        |

Round to the nearest whole day, then keep it between 1 and 14.

## Step B: the due date

```text
no lastWateredOn:
    added before today  -> due today,    reason catch_up
    added today         -> due tomorrow, reason first_day
due = lastWateredOn + interval, reason schedule

rain: place is not a balcony, rain >= 2 mm and due <= tomorrow -> due tomorrow, reason rain (done)
hot/cold (only if due is today or tomorrow):
    max temp <= 15                          -> due + 1 day, reason cold_day
    max temp >= 38 (May to Sept) or >= 30   -> due - 1 day, reason hot_day   (only if due is after today)
due before today: one task, today. reason catch_up if 2 or more days late, else schedule
never before noWaterBefore
```

The task is in `GET /care/today` when `due` is today (and the plant was not already watered today). `amountCups`: small 0.5, medium 1, large 2. `bestTime`: `morning` from May to September, otherwise `any`.

## Three things added to the Flutter team's rules

1. **Watered today is not due again today.** With an interval of 1 day on a hot day, the original rules brought a plant back the same day it was watered. Now it is due tomorrow at the earliest.
2. **"Soil is still wet" works before the first watering.** The original rules returned early for a plant that was never watered and ignored `noWaterBefore`, so tapping it did nothing for a brand-new plant.
3. **Completing is checked with and without the weather.** A task is accepted when it is due today with the weather, or without it, so a weather change (or failure) between showing the task and tapping "done" does not give a confusing `task_not_due`.

None of these changes any of the 11 cases below.

`first_day` is never visible in `/care/today`: it is the reason for a plant added today, which is due tomorrow, and tomorrow it is `catch_up` (it was added before that day).

## Test cases

Every plant was added on 2026-10-01, except cases 3 and 4. They run in `tests/care.rules.test.js`.

| #   | Plant                                        | Today      | Last watered | Weather (maxC / rainMm) | Interval | Due        | Reason      |
| --- | -------------------------------------------- | ---------- | ------------ | ----------------------- | -------- | ---------- | ----------- |
| 1   | basil, medium, growing, balcony              | 2026-12-20 | 2026-12-17   | 20 / 0                  | 3        | 2026-12-20 | `schedule`  |
| 2   | basil, medium, growing, balcony              | 2026-12-20 | 2026-12-19   | 20 / 0                  | 3        | 2026-12-22 | `schedule`  |
| 3   | basil, added 2026-12-20                      | 2026-12-20 | never        | null                    | 3        | 2026-12-21 | `first_day` |
| 4   | basil, added 2026-12-18                      | 2026-12-20 | never        | null                    | 3        | 2026-12-20 | `catch_up`  |
| 5   | basil, medium, growing, balcony              | 2026-12-20 | 2026-12-17   | 14 / 0                  | 3        | 2026-12-21 | `cold_day`  |
| 6   | basil, medium, growing, balcony              | 2026-12-20 | 2026-12-18   | 31 / 0                  | 3        | 2026-12-20 | `hot_day`   |
| 7   | tomato, large, fruiting, roof                | 2026-12-20 | 2026-12-18   | 20 / 5                  | 2        | 2026-12-21 | `rain`      |
| 8   | basil, medium, growing, balcony              | 2026-12-20 | 2026-12-17   | 20 / 5                  | 3        | 2026-12-20 | `schedule`  |
| 9   | pepper, medium, growing, balcony             | 2026-12-20 | 2026-12-10   | null                    | 5        | 2026-12-20 | `catch_up`  |
| 10  | mint, small, growing, balcony                | 2026-07-10 | 2026-07-09   | 34 / 0                  | 1        | 2026-07-10 | `schedule`  |
| 11  | basil, 1 wet tap, `noWaterBefore` 2026-12-21 | 2026-12-20 | 2026-12-17   | null                    | 4        | 2026-12-21 | `schedule`  |
