import { LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_MS } from '@/lib/constants';

// Rate limit login berbasis email, disimpan di memory proses server.
// Cukup untuk deployment satu instance. Untuk multi-instance/serverless,
// ganti penyimpanan Map ini dengan Redis atau tabel database.
const attempts = new Map();
const MAX_KEYS = 10_000;

function prune(now) {
  if (attempts.size < MAX_KEYS) return;

  for (const [key, timestamps] of attempts) {
    const lastAttempt = timestamps[timestamps.length - 1] || 0;
    if (lastAttempt + LOGIN_WINDOW_MS <= now) {
      attempts.delete(key);
    }
  }
}

function recentAttempts(key) {
  const now = Date.now();
  const timestamps = attempts.get(key);

  if (!timestamps) return { now, timestamps: [] };

  const recent = timestamps.filter((time) => time + LOGIN_WINDOW_MS > now);

  if (recent.length === 0) {
    attempts.delete(key);
  } else {
    attempts.set(key, recent);
  }

  return { now, timestamps: recent };
}

export function isLoginBlocked(key) {
  const { now, timestamps } = recentAttempts(key);

  if (timestamps.length < LOGIN_MAX_ATTEMPTS) {
    return { blocked: false };
  }

  const retryAfterMs = timestamps[0] + LOGIN_WINDOW_MS - now;
  return { blocked: true, retryAfterMs };
}

export function recordLoginFailure(key) {
  const { now, timestamps } = recentAttempts(key);

  timestamps.push(now);
  attempts.set(key, timestamps);
  prune(now);
}

export function clearLoginFailures(key) {
  attempts.delete(key);
}
