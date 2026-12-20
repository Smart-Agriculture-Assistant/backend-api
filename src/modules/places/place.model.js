import mongoose from 'mongoose';

export const PLACE_KINDS = ['balcony', 'roof', 'garden', 'field'];

const placeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: PLACE_KINDS, required: true },
  },
  { timestamps: true, collection: 'places' },
);

export const Place = mongoose.model('Place', placeSchema);
