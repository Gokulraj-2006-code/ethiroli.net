import { AuthorizationError } from '../utils/errors.js';
import { getAllowedOrigins, isAllowedOrigin } from '../config/constants.js';

const extractRequestOrigin = (originHeader, refererHeader) => {
  if (originHeader) {
    return String(originHeader).trim();
  }
  if (!refererHeader) {
    return null;
  }
  try {
    return new URL(refererHeader).origin;
  } catch {
    return null;
  }
};

export const csrfProtection = (req, res, next) => {
  const mutatingMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];
  if (!mutatingMethods.includes(req.method)) {
    return next();
  }

  const origin = req.headers.origin;
  const referer = req.headers.referer;

  // In development, allow server-to-server or curl/Postman requests without Origin/Referer
  if (process.env.NODE_ENV === 'development' && !origin && !referer) {
    return next();
  }

  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.length === 0) {
    return next(new AuthorizationError('CSRF Blocked: ALLOWED_ORIGINS is not configured.'));
  }

  if (!origin && !referer) {
    return next(new AuthorizationError('CSRF Blocked: No Origin or Referer header present.'));
  }

  const checkUrl = extractRequestOrigin(origin, referer);

  if (!checkUrl || !isAllowedOrigin(checkUrl, { allowEmpty: false })) {
    const details = process.env.NODE_ENV === 'production'
      ? { receivedOrigin: checkUrl || null }
      : { allowedOrigins, receivedOrigin: checkUrl || null };

    return next(new AuthorizationError(
      `CSRF Blocked: Request origin '${checkUrl || 'invalid'}' is not in the allowed list.`,
      details
    ));
  }

  next();
};
