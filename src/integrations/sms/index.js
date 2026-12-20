import { env } from '../../config/env.js';
import { AppError } from '../../common/errors/AppError.js';

const text = (code, lang) =>
  lang === 'en'
    ? `${env.appName}: your verification code is ${code}`
    : `${env.appName}: رمز التحقق الخاص بك هو ${code}`;

async function sendWithTwilio({ phone, code, lang }) {
  const { accountSid, authToken, from } = env.sms.twilio;
  if (!accountSid || !authToken || !from) throw new AppError(503, 'provider_unavailable');
  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ To: phone, From: from, Body: text(code, lang) }),
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok) {
    console.error(`Twilio rejected the SMS (HTTP ${response.status})`);
    throw new AppError(503, 'provider_unavailable');
  }
}

async function sendToConsole({ phone, code }) {
  // Development only. In production this would leak codes into the logs, so it refuses.
  if (env.isProduction) throw new AppError(503, 'provider_unavailable');
  console.info(`[sms:console] code for ${phone}: ${code}`);
}

// Replaceable in tests: smsClient.sendOtp = async () => {}
export const smsClient = {
  async sendOtp(message) {
    if (env.sms.provider === 'twilio') return sendWithTwilio(message);
    return sendToConsole(message);
  },
};
