import mongoose from 'mongoose';
import { POT_SIZES } from '../plants/plant.model.js';

export const STARTED_AS = ['seed', 'seedling', 'grown'];
export const STAGES = ['seedling', 'growing', 'flowering', 'fruiting'];
export { POT_SIZES };

// Calendar days (plantingDate, addedOn, lastWateredOn, noWaterBefore) are 'YYYY-MM-DD'
// strings in the app time zone (Africa/Cairo), so they can never shift by a day.
const userPlantSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    plant: { type: mongoose.Schema.Types.ObjectId, ref: 'Plant', required: true },
    place: { type: mongoose.Schema.Types.ObjectId, ref: 'Place', required: true },
    nickname: { type: String, trim: true, maxlength: 40, default: null },
    potSize: { type: String, enum: POT_SIZES, required: true },
    startedAs: { type: String, enum: STARTED_AS, required: true },
    stage: { type: String, enum: STAGES, required: true },
    plantingDate: { type: String, required: true },
    addedOn: { type: String, required: true },
    photoUrl: { type: String, default: null },

    // Watering state used by the care rules.
    lastWateredOn: { type: String, default: null },
    noWaterBefore: { type: String, default: null }, // "soil is still wet" pushes it to tomorrow
    wetTaps: { type: Number, default: 0, min: 0, max: 4 }, // each tap makes the interval longer
  },
  { timestamps: true, collection: 'user_plants' },
);

userPlantSchema.index({ user: 1, createdAt: 1 });

export const UserPlant = mongoose.model('UserPlant', userPlantSchema);
