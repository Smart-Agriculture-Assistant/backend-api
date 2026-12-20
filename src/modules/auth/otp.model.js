import mongoose from 'mongoose';

// One row per phone: the latest code, stored as a keyed hash (never the code itself).
const otpSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, unique: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    lastSentAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { collection: 'otp_codes' },
);

export const OtpCode = mongoose.model('OtpCode', otpSchema);
