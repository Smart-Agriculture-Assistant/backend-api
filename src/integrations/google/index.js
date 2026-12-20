import { OAuth2Client } from 'google-auth-library';
import { env } from '../../config/env.js';
import { AppError } from '../../common/errors/AppError.js';

const client = new OAuth2Client();

// Returns { sub, email, emailVerified, name, picture } for a valid Google ID token.
// Replaceable in tests: googleVerifier.verify = async () => ({ ... })
export const googleVerifier = {
  async verify(idToken) {
    if (env.google.clientIds.length === 0) throw new AppError(503, 'provider_unavailable');
    try {
      const ticket = await client.verifyIdToken({ idToken, audience: env.google.clientIds });
      const payload = ticket.getPayload();
      return {
        sub: payload.sub,
        email: payload.email?.toLowerCase(),
        emailVerified: payload.email_verified === true,
        name: payload.name,
        picture: payload.picture,
      };
    } catch {
      throw new AppError(401, 'invalid_google_token');
    }
  },
};
