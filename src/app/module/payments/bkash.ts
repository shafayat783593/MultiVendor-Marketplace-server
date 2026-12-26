import { AppError } from "../../utils/AppError.js";
import { getRedisClient } from "../../lib/redis.js";

// bKash tokenized checkout
const env = () => process.env;
const TOKEN_KEY = "bkash:id-token";

const post = async <T>(path: string, headers: Record<string, string>, body: object): Promise<T> => {
  const response = await fetch(`${env().BKASH_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => {
    throw new AppError(504, "bKash did not respond, please try again");
  });
  return (await response.json()) as T;
};

export const bkashEnabled = () =>
  Boolean(env().BKASH_BASE_URL && env().BKASH_APP_KEY && env().BKASH_APP_SECRET);

const token = async () => {
  const redis = getRedisClient();
  const cached = redis.isReady ? await redis.get(TOKEN_KEY).catch(() => null) : null;
  if (cached) return cached as string;
  const data = await post<{ id_token?: string }>(
    "/tokenized/checkout/token/grant",
    { username: env().BKASH_USERNAME!, password: env().BKASH_PASSWORD! },
    { app_key: env().BKASH_APP_KEY, app_secret: env().BKASH_APP_SECRET },
  );
  if (!data.id_token) throw new AppError(502, "Could not connect to bKash");
  // id_token lives about an hour
  if (redis.isReady) await redis.set(TOKEN_KEY, data.id_token, { EX: 3300 }).catch(() => null);
  return data.id_token;
};

const call = async <T>(path: string, body: object) =>
  post<T>(path, { Authorization: await token(), "X-App-Key": env().BKASH_APP_KEY! }, body);

export interface BkashResult {
  paymentID?: string;
  bkashURL?: string;
  trxID?: string;
  transactionStatus?: string;
  amount?: string;
}

export const bkash = {
  create: (amount: string, invoice: string, callbackURL: string) =>
    call<BkashResult>("/tokenized/checkout/create", {
      mode: "0011",
      payerReference: invoice,
      callbackURL,
      amount,
      currency: "BDT",
      intent: "sale",
      merchantInvoiceNumber: invoice,
    }),
  execute: (paymentID: string) => call<BkashResult>("/tokenized/checkout/execute", { paymentID }),
  query: (paymentID: string) =>
    call<BkashResult>("/tokenized/checkout/payment/status", { paymentID }),
};
