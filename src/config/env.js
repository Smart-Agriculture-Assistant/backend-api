import 'dotenv/config';

const isTest = process.env.NODE_ENV === 'test';
const required = ['MONGODB_URI', 'JWT_ACCESS_SECRET'];

if (!isTest) {
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

const list = (value) =>
  (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const flag = (value, fallback) =>
  value === undefined ? fallback : ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());

// Express "trust proxy": 0/false = off, a number = hops, anything else is passed through.
function parseTrustProxy(value) {
  const text = String(value).trim().toLowerCase();
  if (text === '' || text === '0' || text === 'false') return false;
  if (text === 'true') return true;
  return /^\d+$/.test(text) ? Number(text) : value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest,
  port: Number(process.env.PORT ?? 3000),
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY ?? '1'),
  mongoUri: process.env.MONGODB_URI,
  syncIndexesOnStart: flag(process.env.SYNC_INDEXES_ON_START, true),
  corsOrigins: list(process.env.CORS_ORIGINS),
  appName: process.env.APP_NAME ?? 'Sidora',
  // "Today" in the whole API is the calendar day in this zone (never UTC, never the phone's).
  timeZone: process.env.APP_TIME_ZONE ?? 'Africa/Cairo',
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    accessTtl: process.env.ACCESS_TOKEN_TTL ?? '15m',
    refreshTtlDays: Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 30),
  },
  google: {
    clientIds: list(process.env.GOOGLE_CLIENT_IDS),
  },
  sms: {
    provider: process.env.SMS_PROVIDER ?? 'console', // console | twilio
    twilio: {
      accountSid: process.env.TWILIO_ACCOUNT_SID,
      authToken: process.env.TWILIO_AUTH_TOKEN,
      from: process.env.TWILIO_FROM,
    },
  },
  otp: {
    testPhones: list(process.env.OTP_TEST_PHONES),
    testCode: process.env.OTP_TEST_CODE ?? '123456',
  },
  weather: {
    baseUrl: process.env.WEATHER_BASE_URL ?? 'https://api.open-meteo.com/v1/forecast',
    timeoutMs: Number(process.env.WEATHER_TIMEOUT_MS ?? 4000),
    cacheMinutes: Number(process.env.WEATHER_CACHE_MINUTES ?? 60),
  },
  llm: {
    apiKey: process.env.LLM_API_KEY,
    model: process.env.LLM_MODEL,
  },
  fcm: { serviceAccountPath: process.env.FCM_SERVICE_ACCOUNT_PATH },
  uploadsDir: process.env.UPLOADS_DIR ?? './uploads',
};
