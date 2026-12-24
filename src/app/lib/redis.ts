import { createClient, type RedisClientType } from "redis";
import config from "../config/index.js";

let redisClient: RedisClientType | null = null;

export function getRedisClient(): RedisClientType {
  if (!redisClient) {
    redisClient = createClient({
      url: config.redis_url,
      ...(config.redis_password ? { password: config.redis_password } : {}),
    });
    redisClient.on("error", (err) => {
      console.error("Redis Client Error:", err);
    });
  }
  return redisClient;
}

export async function connectRedis(): Promise<void> {
  const client = getRedisClient();
  if (!client.isOpen) {
    await client.connect();
  }
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient?.isOpen) {
    await redisClient.quit();
    redisClient = null;
  }
}

export async function getRedis(): Promise<RedisClientType> {
  const client = getRedisClient();
  if (!client.isOpen) {
    await connectRedis();
  }
  return client;
}
