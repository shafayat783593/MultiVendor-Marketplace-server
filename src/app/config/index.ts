import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

export default {
  node_env: process.env.NODE_ENV || "development",
  port: process.env.PORT || 4000,
  api_version: process.env.API_VERSION || "v1",
  api_prefix: process.env.API_PREFIX || "/api",
  database_url: process.env.DATABASE_URL!,
  database_pool_url: process.env.DATABASE_POOL_URL,
  redis_url: process.env.REDIS_URL || "redis://localhost:6379",
  redis_password: process.env.REDIS_PASSWORD,
  jwt_access_secret: process.env.JWT_ACCESS_SECRET!,
  jwt_refresh_secret: process.env.JWT_REFRESH_SECRET!,
  jwt_access_expiry: process.env.JWT_ACCESS_EXPIRY || "15m",
  jwt_refresh_expiry: process.env.JWT_REFRESH_EXPIRY || "7d",
  jwt_issuer: process.env.JWT_ISSUER || "marketplace-api",
  jwt_audience: process.env.JWT_AUDIENCE || "marketplace-client",
  cookie_domain: process.env.COOKIE_DOMAIN || "localhost",
  cookie_secure: process.env.COOKIE_SECURE === "true",
  cookie_same_site: (process.env.COOKIE_SAME_SITE || "lax") as "lax" | "strict" | "none",
  frontend_url: process.env.FRONTEND_URL || "http://localhost:3000",
  smtp_host: process.env.SMTP_HOST,
  smtp_port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : undefined,
  smtp_user: process.env.SMTP_USER,
  smtp_pass: process.env.SMTP_PASS,
  email_from: process.env.EMAIL_FROM || "noreply@marketplace.com",
  email_from_name: process.env.EMAIL_FROM_NAME || "Marketplace",
  cloudinary_cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  cloudinary_api_key: process.env.CLOUDINARY_API_KEY,
  cloudinary_api_secret: process.env.CLOUDINARY_API_SECRET,
  payment_gateway_url: process.env.PAYMENT_GATEWAY_URL,
  payment_store_id: process.env.PAYMENT_STORE_ID,
  payment_store_password: process.env.PAYMENT_STORE_PASSWORD,
  payment_success_url: process.env.PAYMENT_SUCCESS_URL,
  payment_fail_url: process.env.PAYMENT_FAIL_URL,
  payment_cancel_url: process.env.PAYMENT_CANCEL_URL,
  payment_ipn_url: process.env.PAYMENT_IPN_URL,
  rate_limit_window_ms: process.env.RATE_LIMIT_WINDOW_MS
    ? parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10)
    : 900000,
  rate_limit_max_requests: process.env.RATE_LIMIT_MAX_REQUESTS
    ? parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10)
    : 100,
  max_file_size: process.env.MAX_FILE_SIZE ? parseInt(process.env.MAX_FILE_SIZE, 10) : 5242880,
  upload_dir: process.env.UPLOAD_DIR || "./uploads",
  log_level: process.env.LOG_LEVEL || "debug",
  // OpenRouter
  openrouter_api_key: process.env.OPENROUTER_API_KEY,

  openrouter_base_url: process.env.OPENROUTER_BASE_URL,

  openrouter_chat_model: process.env.OPENROUTER_CHAT_MODEL,

  openrouter_embedding_model: process.env.OPENROUTER_EMBEDDING_MODEL,
};
