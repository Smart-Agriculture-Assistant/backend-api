// Runs before every test file, before the app reads its environment.
process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-secret-that-is-long-enough-for-hs256';
process.env.OTP_TEST_PHONES = '+201000000000';
process.env.OTP_TEST_CODE = '123456';
process.env.GOOGLE_CLIENT_IDS = 'test-client-id';
