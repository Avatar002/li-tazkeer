import { net } from 'electron';
import type { DetectedLocation } from '@shared/types';

/** One-time IP geolocation used only when the user taps "auto-detect"; everything else works offline. */
export async function detectLocation(): Promise<DetectedLocation> {
  const res = await net.fetch('https://ipwho.is/', { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Location service returned ${res.status}`);
  const j = (await res.json()) as {
    success?: boolean; latitude?: number; longitude?: number; city?: string; country_code?: string; timezone?: { id?: string };
  };
  if (!j.success || typeof j.latitude !== 'number' || typeof j.longitude !== 'number') throw new Error('Could not determine location');
  return {
    latitude: j.latitude,
    longitude: j.longitude,
    city: j.city ?? '',
    countryCode: j.country_code ?? '',
    timezone: j.timezone?.id ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}
