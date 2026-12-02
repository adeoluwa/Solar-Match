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

  if (await isTokenBlocked(token)) {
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

