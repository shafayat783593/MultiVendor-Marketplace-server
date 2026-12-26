import { createHash } from "node:crypto";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { getRedisClient } from "../lib/redis.js";

const key = (token: string) => `revoked:${createHash("sha256").update(token).digest("hex")}`;

/** Remember a logged-out token until it would have expired anyway. */
export const revokeToken = async (token?: string) => {
  const redis = getRedisClient();
  if (!token || !redis.isReady) return;
  const exp = (jwt.decode(token) as JwtPayload | null)?.exp;
  const ttl = exp ? exp - Math.floor(Date.now() / 1000) : 0;
  if (ttl > 0) await redis.set(key(token), "1", { EX: ttl }).catch(() => null);
};

// Redis down => fail open: the cookie is still cleared and tokens are short lived.
export const isRevoked = async (token: string) => {
  const redis = getRedisClient();
  if (!redis.isReady) return false;
  return Boolean(await redis.get(key(token)).catch(() => null));
};
