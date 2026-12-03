const IORedis = require("ioredis");

// The worker needs its own Redis connection. BullMQ workers require
// maxRetriesPerRequest: null so they keep waiting through a Redis hiccup
// instead of crashing. Don't reuse src/shared/config/redis.js: that one is set
// to fail fast, which is right for the web app but wrong for a worker.
const connection = new IORedis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

connection.on("connect", () => console.log("[redis] connected"));
connection.on("error", (err) => console.error("[redis] error:", err.message));

module.exports = connection;
