import crypto from "node:crypto";
import Redis from "ioredis";
import "dotenv/config";

const redis = new Redis(process.env.REDIS_URL);
const keyFor = (id) => "token:" + id;

export async function issueToken(payload, ttlSeconds) {
  const value = JSON.stringify(payload);
  if (value === undefined) throw new TypeError("Payload must be JSON-serializable");
  if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
    throw new RangeError("TTL must be a positive integer");
  }
  while (true) {
    const tokenId = crypto.randomBytes(16).toString("hex");
    const stored = await redis.set(keyFor(tokenId), value, "EX", ttlSeconds, "NX");
    if (stored === "OK") return tokenId;
  }
}

export async function consumeToken(tokenId) {
  const value = await redis.getdel(keyFor(tokenId));
  if (value === null) return { ok: false, reason: "invalid" };
  return { ok: true, payload: JSON.parse(value) };
}

export function closeRedis() {
  return redis.quit();
}
