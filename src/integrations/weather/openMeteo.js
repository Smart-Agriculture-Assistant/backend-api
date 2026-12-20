import { env } from '../../config/env.js';
import { clock } from '../../common/utils/clock.js';
import { dateInAppZone } from '../../common/utils/dates.js';

const cache = new Map();
const FAILURE_CACHE_MS = 2 * 60 * 1000;

const round = (n) => Math.round(n * 10) / 10;

async function fetchToday({ lat, lng }) {
  const url = new URL(env.weather.baseUrl);
  url.search = new URLSearchParams({
    latitude: lat.toFixed(2),
    longitude: lng.toFixed(2),
    daily: 'temperature_2m_max,precipitation_sum',
    timezone: env.timeZone,
    forecast_days: '1',
  }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(env.weather.timeoutMs) });
  if (!response.ok) throw new Error(`weather HTTP ${response.status}`);
  const body = await response.json();
  const maxC = body?.daily?.temperature_2m_max?.[0];
  const rainMm = body?.daily?.precipitation_sum?.[0];
  if (typeof maxC !== 'number' || typeof rainMm !== 'number') throw new Error('bad weather body');
  return { maxC: round(maxC), rainMm: round(rainMm) };
}

// Today's { maxC, rainMm } for a place, or null when the service is down. Never throws:
// the care list is calculated without weather in that case. Cached about an hour per place.
// Replaceable in tests: weatherClient.getToday = async () => ({ maxC: 20, rainMm: 0 })
export const weatherClient = {
  async getToday(coords) {
    const now = clock.now();
    const key = `${dateInAppZone(now)}:${coords.lat.toFixed(2)},${coords.lng.toFixed(2)}`;
    const hit = cache.get(key);
    if (hit && hit.expiresAt > now.getTime()) return hit.value;
    try {
      const value = await fetchToday(coords);
      cache.set(key, { value, expiresAt: now.getTime() + env.weather.cacheMinutes * 60 * 1000 });
      return value;
    } catch (err) {
      console.warn(`Weather lookup failed: ${err.message}`);
      cache.set(key, { value: null, expiresAt: now.getTime() + FAILURE_CACHE_MS });
      return null;
    }
  },
};
