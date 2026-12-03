const jwt = require("jsonwebtoken");
const AppError = require("../utils/AppError");
const { isTokenBlocked } = require("../utils/tokenBlocklist");

async function authenticate(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError('Authentication required', 401));
  }

  const token = header.split(' ')[1];

  let payload;

  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    const message = error.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';

    return next(new AppError(message, 401));
  }

  if (!payload.exp) {
    return next(new AppError('Invalid token', 401));
  }

  let blocked;

  try {
    blocked = await isTokenBlocked(token);
  } catch (error) {
    // Redis is down, so we can't tell whether this token was logged out.
    // Refuse it with a 503 instead of a generic 500. We don't let it through,
    // because a logged-out token would work again during the outage.
    console.error('[auth] could not check the logout list:', error.message);
    return next(new AppError('Authentication is temporarily unavailable. Please try again shortly.', 503));
  }

  if (blocked) {
    return next(new AppError('You have logged out. Please log in again', 401));
  }

  req.user = payload;
  next();
}

function authorizeSelf(paramName = 'userId') {
  return (req, res, next) => {
    if (Number(req.params[paramName]) !== req.user.id) {
      return next(new AppError('You can only access your own data', 403));
    }
    next();
  }
}

// Role gate, e.g. authorizeRoles('admin') on admin-only routes.
function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }
    next();
  };
}

module.exports = { authenticate, authorizeSelf, authorizeRoles };

