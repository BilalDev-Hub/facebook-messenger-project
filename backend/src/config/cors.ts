import { env } from './env.js';

type CorsCallback = (err: Error | null, allow?: boolean) => void;

const PRIVATE_HOST_PATTERNS = [
  /^https?:\/\/localhost(:\d+)?$/i,
  /^https?:\/\/127\.0\.0\.1(:\d+)?$/i,
  /^https?:\/\/192\.168\.\d{1,3}\.\d{1,3}(:\d+)?$/i,
  /^https?:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?$/i,
  /^https?:\/\/172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}(:\d+)?$/i,
  /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/i,
  /^https:\/\/[a-z0-9-]+\.ngrok-free\.app$/i,
  /^https:\/\/[a-z0-9-]+\.ngrok\.io$/i,
  /^https:\/\/[a-z0-9-]+\.loca\.lt$/i,
];

function getConfiguredOrigins(): string[] {
  return env.CLIENT_URL.split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

export function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true;

  const normalized = origin.trim().replace(/\/$/, '');
  const configured = getConfiguredOrigins();

  if (configured.includes('*') || configured.includes(normalized)) {
    return true;
  }

  if (env.NODE_ENV !== 'production') {
    return PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(normalized));
  }

  return false;
}

export function createCorsOriginHandler(): (origin: string | undefined, callback: CorsCallback) => void {
  return (origin, callback) => {
    if (isOriginAllowed(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error(`Origin "${origin}" is not allowed by CORS policy.`));
  };
}
