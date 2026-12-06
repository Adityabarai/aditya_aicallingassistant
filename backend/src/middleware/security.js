// Security & Validation Middleware (Rate Limiting, Optional Auth, Input Sanitization)
const rateBuckets = new Map();

export function rateLimiter({ windowMs = 60_000, max = 180 } = {}) {
  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const now = Date.now();
    let bucket = rateBuckets.get(ip);

    if (!bucket || now > bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      rateBuckets.set(ip, bucket);
    }

    bucket.count += 1;
    if (bucket.count > max) {
      return res.status(429).json({ error: 'Too many requests. Please slow down.' });
    }
    next();
  };
}

export function verifyWebhookSignature(req, res, next) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) return next();

  const provided = req.headers['x-webhook-secret'] || req.query.token;
  if (provided !== secret) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }
  return next();
}

export function optionalApiAuth(req, res, next) {
  const apiSecret = process.env.JARVIS_API_SECRET;
  if (!apiSecret) return next();
  if (req.path === '/health' || req.path.startsWith('/calls/webhook')) return next();

  const authHeader = req.headers.authorization || '';
  const headerKey = req.headers['x-api-key'];
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : headerKey;

  if (token !== apiSecret) {
    return res.status(401).json({ error: 'Unauthorized: invalid API key' });
  }
  return next();
}

export function sanitizeString(val, maxLen = 500) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export function isValidPhone(phone) {
  if (typeof phone !== 'string') return false;
  const digits = phone.replace(/[^0-9]/g, '');
  return digits.length >= 7 && digits.length <= 15;
}
