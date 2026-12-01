const jwt = require("jsonwebtoken");
const redis = require("../config/redis");
const { hashToken } = require("./tokens");

// We store a fingerprint (hash) of the token, not the token itself
const keyFor = (token) => `blocklist:${hashToken(token)}`;

// Remember a logged-out token until the time it would have expired anyway
async function blockToken(token) {
  const { exp } = jwt.decode(token);
  const secondsLeft = exp - Math.floor(Date.now() / 1000);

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