import mongoose from 'mongoose';

// A user can sign in with email + password, a phone number (OTP), Google, or as a guest.
// So email, phone and googleId are all optional; each is unique only when present.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 100, default: null },
    email: { type: String, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, trim: true }, // E.164, e.g. +201001234567
    googleId: { type: String },
    passwordHash: { type: String, select: false },
    isGuest: { type: Boolean, default: false },
    avatarUrl: { type: String, default: null },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },

    // Profile. governorate / city are codes such as "giza" (used to pick the weather location).
    governorate: { type: String, trim: true, maxlength: 60 },
    city: { type: String, trim: true, maxlength: 60 },
    language: { type: String, enum: ['ar', 'en'] },
    userType: { type: String, enum: ['home', 'farm'] },
    lat: { type: Number, min: -90, max: 90 },
    lng: { type: Number, min: -180, max: 180 },

    reminders: {
      _id: false,
      enabled: { type: Boolean, default: true },
      time: { type: String, default: '08:30' },
      water: { type: Boolean, default: true },
      tasks: { type: Boolean, default: true },
      seasonTips: { type: Boolean, default: false },
    },
  },
  { timestamps: true, collection: 'users' },
);

const uniqueWhenPresent = (field) => ({
  unique: true,
  name: `${field}_unique`,
  partialFilterExpression: { [field]: { $type: 'string' } },
});

userSchema.index({ email: 1 }, uniqueWhenPresent('email'));
userSchema.index({ phone: 1 }, uniqueWhenPresent('phone'));
userSchema.index({ googleId: 1 }, uniqueWhenPresent('googleId'));

export const User = mongoose.model('User', userSchema);
