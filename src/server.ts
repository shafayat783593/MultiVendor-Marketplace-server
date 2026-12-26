import { PaymentService } from "./app/module/payments/payments.service.js";
import app from "./app.js";
import config from "./app/config/index.js";
import { prisma } from "./app/lib/prisma.js";
import { getRedisClient } from "./app/lib/redis.js";

const PORT = config.port;
const isVercel = !!process.env.VERCEL;

const main = async () => {
  try {
    await prisma.$connect();
    console.log("Connected to the database successfully.");

    await getRedisClient().connect().catch((err) => {
      console.warn("Redis connection failed (continuing):", err);
    });
    console.log("Redis connect attempted.");

    if (process.env.NODE_ENV !== "production") {
      setInterval(
        () => void PaymentService.expirePendingOnlinePayments().catch(console.error),
        60_000,
      );
    }

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Error starting the server:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

// On Vercel serverless we export the app handler (no long-running listener).
// On Render/local we boot the HTTP server.
if (!isVercel) {
  void main();
}

export default app;
