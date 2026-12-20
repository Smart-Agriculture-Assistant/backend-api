import mongoose from 'mongoose';

export const DIFFICULTIES = ['easy', 'medium', 'hard'];
export const POT_SIZES = ['small', 'medium', 'large'];

// The plant catalog. Numbers here are planning values the data team can correct in the database.
const plantSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, lowercase: true, trim: true },
    names: {
      _id: false,
      ar: { type: String, required: true },
      en: { type: String, required: true },
    },
    difficulty: { type: String, enum: DIFFICULTIES, required: true },
    wateringIntervalDays: { type: Number, required: true, min: 1 },
    sunHoursMin: { type: Number, required: true, min: 0, max: 24 },
    harvestDays: { type: Number, required: true, min: 1 },
    bestMonths: { type: [Number], default: [] }, // 1 to 12
    minPotSize: { type: String, enum: POT_SIZES, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'plants' },
);

export const Plant = mongoose.model('Plant', plantSchema);
