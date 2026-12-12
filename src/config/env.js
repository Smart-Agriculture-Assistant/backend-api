import 'dotenv/config';

const isTest = process.env.NODE_ENV === 'test';
const required = ['MONGODB_URI', 'JWT_ACCESS_SECRET'];

if (!isTest) {
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT ?? 3000),
  mongoUri: process.env.MONGODB_URI,
  corsOrigins: (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    accessTtl: process.env.ACCESS_TOKEN_TTL ?? '15m',
    refreshTtlDays: Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 30),
  },
  llm: {
    apiKey: process.env.LLM_API_KEY,
    model: process.env.LLM_MODEL,
  },
  fcm: { serviceAccountPath: process.env.FCM_SERVICE_ACCOUNT_PATH },
  weather: { apiKey: process.env.WEATHER_API_KEY },
  uploadsDir: process.env.UPLOADS_DIR ?? './uploads',
};
