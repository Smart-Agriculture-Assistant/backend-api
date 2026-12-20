import { AppError } from '../../common/errors/AppError.js';
import { clock } from '../../common/utils/clock.js';
import { addDays, dateInAppZone, monthOf, today } from '../../common/utils/dates.js';
import { isObjectId } from '../../common/utils/objectId.js';
import { resolveCoordinates } from '../../integrations/weather/locations.js';
import { weatherClient } from '../../integrations/weather/openMeteo.js';
import * as profileService from '../profile/profile.service.js';
import * as userPlantsService from '../userPlants/userPlants.service.js';
import { CareTask } from './careTask.model.js';
import { CareLog } from './careLog.model.js';
import { amountCups, bestTime, nextWatering } from './care.rules.js';

// Deleting a plant (or the account) removes its tasks and logs too.
userPlantsService.onPlantsRemoved(async (userId, plantIds) => {
  await Promise.all([
    CareTask.deleteMany({ user: userId, userPlant: { $in: plantIds } }),
    CareLog.deleteMany({ user: userId, userPlant: { $in: plantIds } }),
  ]);
});

// Which tasks can be skipped ("optional"). Watering never can.
const isOptional = () => false;

async function getWeather(userId) {
  const coords = resolveCoordinates(await profileService.getLocation(userId));
  return weatherClient.getToday(coords);
}

async function ensureTasks(userId, plants) {
  if (plants.length === 0) return new Map();
  const ids = plants.map((p) => p.id);
  const load = () => CareTask.find({ userPlant: { $in: ids }, type: 'water' });
  let tasks = await load();
  const have = new Set(tasks.map((t) => String(t.userPlant)));
  const missing = ids.filter((id) => !have.has(id));
  if (missing.length > 0) {
    // The unique index makes this safe when two requests arrive together.
    await CareTask.bulkWrite(
      missing.map((id) => ({
        updateOne: {
          filter: { userPlant: id, type: 'water' },
          update: {
            $setOnInsert: { user: userId, userPlant: id, type: 'water', snoozedUntil: null },
          },
          upsert: true,
        },
      })),
      { ordered: false },
    ).catch((err) => {
      if (err.code !== 11000 && !err.writeErrors?.every((e) => e.code === 11000)) throw err;
    });
    tasks = await load();
  }
  return new Map(tasks.map((t) => [String(t.userPlant), t]));
}

function toTaskDto(task, plant, due, day, month) {
  const snoozed = task.snoozedUntil && dateInAppZone(task.snoozedUntil) === day;
  return {
    id: task.id,
    userPlantId: plant.id,
    placeId: plant.placeId,
    type: task.type,
    reason: due.reason,
    amountCups: amountCups(plant.potSize),
    bestTime: bestTime(month),
    optional: isOptional(task.type),
    snoozedUntil: snoozed ? task.snoozedUntil.toISOString() : null,
  };
}

// GET /care/today (and the answer of every task action).
export async function getToday(userId) {
  const day = today();
  const month = monthOf(day);
  const [plants, weather] = await Promise.all([
    userPlantsService.listForCare(userId),
    getWeather(userId),
  ]);
  const tasks = await ensureTasks(userId, plants);

  const open = [];
  for (const plant of plants) {
    const due = nextWatering(plant, day, month, weather);
    if (due.due === day && plant.lastWateredOn !== day) {
      open.push(toTaskDto(tasks.get(plant.id), plant, due, day, month));
    }
  }
  return { date: day, weather, tasks: open };
}

async function findTaskOrThrow(userId, taskId) {
  const task = isObjectId(taskId) ? await CareTask.findOne({ _id: taskId, user: userId }) : null;
  const plant = task ? await userPlantsService.getForCare(userId, task.userPlant) : null;
  if (!task || !plant) throw new AppError(404, 'task_not_found');
  return { task, plant };
}

export async function complete(userId, taskId) {
  const { task, plant } = await findTaskOrThrow(userId, taskId);
  const day = today();

  if (plant.lastWateredOn !== day) {
    const month = monthOf(day);
    const weather = await getWeather(userId);
    // Allowed when due today with the weather, or without it (the weather can change or
    // fail between showing the task and tapping done).
    const dueNow = nextWatering(plant, day, month, weather).due === day;
    const dueBase = nextWatering(plant, day, month, null).due === day;
    if (!dueNow && !dueBase) throw new AppError(409, 'task_not_due');

    const before = await userPlantsService.markWatered(userId, plant.id, day);
    if (before) {
      await CareLog.create({
        user: userId,
        userPlant: plant.id,
        task: task.id,
        type: task.type,
        doneOn: day,
        prevLastWateredOn: before.lastWateredOn,
        prevNoWaterBefore: before.noWaterBefore,
        prevSnoozedUntil: task.snoozedUntil,
      });
      task.snoozedUntil = null;
      await task.save();
    }
  }
  // Already done today (double tap): nothing changes, no second log.
  return getToday(userId);
}

export async function undo(userId, taskId) {
  const { task, plant } = await findTaskOrThrow(userId, taskId);
  const log = await CareLog.findOneAndDelete(
    { user: userId, task: task.id, doneOn: today() },
    { sort: { createdAt: -1 } },
  );
  if (!log) throw new AppError(409, 'nothing_to_undo');
  await userPlantsService.restoreWatering(userId, plant.id, {
    lastWateredOn: log.prevLastWateredOn,
    noWaterBefore: log.prevNoWaterBefore,
  });
  task.snoozedUntil = log.prevSnoozedUntil;
  await task.save();
  return getToday(userId);
}

// "Later today": the task stays in today's list with snoozedUntil set. null clears it.
export async function snooze(userId, taskId, snoozedUntil) {
  const { task } = await findTaskOrThrow(userId, taskId);
  if (snoozedUntil === null) {
    task.snoozedUntil = null;
  } else {
    const when = new Date(snoozedUntil);
    const laterToday =
      !Number.isNaN(when.getTime()) && when > clock.now() && dateInAppZone(when) === today();
    if (!laterToday) {
      throw AppError.validation([{ field: 'snoozedUntil', code: 'snooze_invalid' }]);
    }
    task.snoozedUntil = when;
  }
  await task.save();
  return getToday(userId);
}

export async function skip(userId, taskId) {
  const { task } = await findTaskOrThrow(userId, taskId);
  if (!isOptional(task.type)) throw new AppError(409, 'task_not_skippable');
  return getToday(userId);
}

export async function soilWet(userId, taskId) {
  const { plant } = await findTaskOrThrow(userId, taskId);
  await userPlantsService.registerWetSoil(userId, plant.id, addDays(today(), 1));
  return getToday(userId);
}
