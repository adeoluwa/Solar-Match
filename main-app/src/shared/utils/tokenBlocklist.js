const jwt = require("jsonwebtoken");
const redis = require("../config/redis");
const { hashToken } = require("./tokens");
const AppError = require("./AppError");

const keyFor = (token) => `blocklist:${hashToken(token)}`;

async function blockToken(token) {
  let payload;

  try {
    // verify checks the signature and the expiry, and throws if the token is bad
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new AppError("Invalid token", 401);
  }

  // No expiry means we can't pick a Redis TTL, so refuse the token
  if (!payload.exp) {
    throw new AppError("Invalid token", 401);
  }

  const secondsLeft = payload.exp - Math.floor(Date.now() / 1000);

  if (secondsLeft > 0) {
    await redis.set(keyFor(token), "1", "EX", secondsLeft);
  }
}
// True when this token has been logged out
async function isTokenBlocked(token) {
  const found = await redis.exists(keyFor(token));
  return found === 1;
}

module.exports = { blockToken, isTokenBlocked };