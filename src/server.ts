import { PaymentService } from "./app/module/payments/payments.service.js";
import app from "./app.js";
import config from "./app/config/index.js";
import { prisma } from "./app/lib/prisma.js";
import { getRedisClient } from "./app/lib/redis.js";

const PORT = config.port;

const main = async () => {
  try {
    await prisma.$connect();
    console.log("Connected to the database successfully.");

    await getRedisClient().connect();
    console.log("Redis connected successfully.");

    if (process.env.NODE_ENV !== "production") {
      setInterval(
        () => void PaymentService.expirePendingOnlinePayments().catch(console.error),
        60_000,
      );

      app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
      });
    }
  } catch (error) {
    console.error("Error starting the server:", error);
    await prisma.$disconnect();
    if (process.env.NODE_ENV !== "production") {
      process.exit(1);
    }
  }
};

main();

export default app;
