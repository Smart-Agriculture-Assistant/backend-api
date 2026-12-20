import mongoose from 'mongoose';

// One row per completed task. It keeps the values from before, so "undo" can put them back.
const careLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userPlant: { type: mongoose.Schema.Types.ObjectId, ref: 'UserPlant', required: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'CareTask', required: true },
    type: { type: String, required: true },
    doneOn: { type: String, required: true }, // 'YYYY-MM-DD' in Africa/Cairo
    prevLastWateredOn: { type: String, default: null },
    prevNoWaterBefore: { type: String, default: null },
    prevSnoozedUntil: { type: Date, default: null },
  },
  { timestamps: true, collection: 'care_logs' },
);

careLogSchema.index({ task: 1, doneOn: 1 });
careLogSchema.index({ userPlant: 1, createdAt: -1 });

export const CareLog = mongoose.model('CareLog', careLogSchema);
