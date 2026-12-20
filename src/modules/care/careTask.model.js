import mongoose from 'mongoose';

export const TASK_TYPES = ['water']; // later: fertilize, prune, stake, repot, harvest, photo, treat, recheck

// One row per plant and task type. It only carries the stable task id and the snooze.
// What is due today is calculated when the list is requested.
const careTaskSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userPlant: { type: mongoose.Schema.Types.ObjectId, ref: 'UserPlant', required: true },
    type: { type: String, enum: TASK_TYPES, required: true },
    snoozedUntil: { type: Date, default: null },
  },
  { timestamps: true, collection: 'care_tasks' },
);

careTaskSchema.index({ userPlant: 1, type: 1 }, { unique: true });

export const CareTask = mongoose.model('CareTask', careTaskSchema);
