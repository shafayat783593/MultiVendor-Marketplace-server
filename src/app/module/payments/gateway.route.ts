import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { auth } from "../../middleware/auth.js";
import { Role, type Payment } from "@prisma/client";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { PAYMENT_EXPIRY } from "../../config/constants.js";
import { bkash, bkashEnabled } from "./bkash.js";

const env = () => process.env;
const front = () => env().FRONTEND_URL ?? "http://localhost:3000";
const base = () => `${env().BACKEND_URL ?? "http://localhost:4000"}/api/v1/gateway`;
const router = Router();

const sslEnabled = () =>
  Boolean(env().PAYMENT_GATEWAY_URL && env().PAYMENT_STORE_ID && env().PAYMENT_STORE_PASSWORD);

const done = (ok: boolean, orderId?: string, reason?: string) => {
  const query = new URLSearchParams({
    ...(orderId ? { orderId } : {}),
    ...(reason ? { reason } : {}),
  });
  return `${front()}/payment/${ok ? "success" : "failed"}?${query}`;
};

/** Idempotent: callback and IPN may both arrive for the same payment. */
const markPaid = async (payment: Payment) => {
  await prisma.$transaction(async (tx) => {
    const first = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "PAID" } },
      data: { status: "PAID", paidAt: new Date() },
    });
    if (!first.count) return;
    const active = await tx.order.updateMany({
      where: { id: payment.orderId, status: "PENDING", paymentStatus: { not: "PAID" } },
      data: { paymentStatus: "PAID" },
    });
    // money arrived for an expired / cancelled / already paid order: keep a trail for a manual refund
    if (!active.count)
      await tx.auditLog.create({
        data: { action: "PAYMENT_NEEDS_REFUND", entityType: "Payment", entityId: payment.id },
      });
  });
};

const markFailed = (id: string) =>
  prisma.payment.updateMany({ where: { id, status: "PENDING" }, data: { status: "FAILED" } });

router.get("/methods", (_req, res) => {
  res.json({ success: true, data: { cod: true, sslcommerz: sslEnabled(), bkash: bkashEnabled() } });
});

// Also used to retry a failed payment, until the order's payment window closes.
router.post(
  "/init/:orderId",
  auth(Role.CUSTOMER),
  catchAsync(async (req, res) => {
    const provider = req.body?.provider === "BKASH" ? "BKASH" : "SSLCOMMERZ";
    if (provider === "BKASH" ? !bkashEnabled() : !sslEnabled())
      throw new AppError(503, `${provider === "BKASH" ? "bKash" : "SSLCommerz"} is not configured`);
    const order = await prisma.order.findUnique({
      where: { id: req.params.orderId as string },
      include: { customer: true },
    });
    if (!order || order.customerId !== req.user!.userId) throw new AppError(404, "Order not found");
    if (
      order.paymentMethod !== "ONLINE_GATEWAY" ||
      order.status !== "PENDING" ||
      order.paymentStatus === "PAID"
    ) {
      throw new AppError(400, "This order cannot be paid online");
    }
    const expiresAt = new Date(
      order.createdAt.getTime() + PAYMENT_EXPIRY.ONLINE_MINUTES * 60 * 1000,
    );
    if (expiresAt.getTime() < Date.now())
      throw new AppError(400, "Payment window expired. Please order again.");

    const tranId = `${order.orderNumber}-${Date.now()}`;
    const payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        method: "ONLINE_GATEWAY",
        amountBdt: order.totalBdt,
        provider,
        providerReference: tranId,
        expiredAt: expiresAt,
      },
    });

    if (provider === "BKASH") {
      const created = await bkash.create(
        String(order.totalBdt),
        tranId,
        `${base()}/bkash/callback`,
      );
      if (!created.bkashURL || !created.paymentID) {
        await markFailed(payment.id);
        throw new AppError(502, "bKash rejected the request");
      }
      await prisma.payment.update({
        where: { id: payment.id },
        data: { providerReference: created.paymentID },
      });
      res.json({ success: true, data: { url: created.bkashURL } });
      return;
    }

    const callback = (name: string) => `${base()}/sslcommerz/${name}`;
    const reply = await fetch(env().PAYMENT_GATEWAY_URL!, {
      method: "POST",
      signal: AbortSignal.timeout(20_000),
      body: new URLSearchParams({
        store_id: env().PAYMENT_STORE_ID!,
        store_passwd: env().PAYMENT_STORE_PASSWORD!,
        total_amount: String(order.totalBdt),
        currency: "BDT",
        tran_id: tranId,
        success_url: callback("success"),
        fail_url: callback("fail"),
        cancel_url: callback("cancel"),
        ipn_url: callback("ipn"),
        cus_name: order.customer.fullName,
        cus_email: order.customer.email,
        cus_phone: order.customer.phone ?? "01700000000",
        cus_add1: order.shippingAddress,
        cus_city: "Dhaka",
        cus_country: "Bangladesh",
        shipping_method: "NO",
        product_name: order.orderNumber,
        product_category: "general",
        product_profile: "general",
      }),
    });
    const data = (await reply.json()) as { GatewayPageURL?: string };
    if (!data.GatewayPageURL) {
      await markFailed(payment.id);
      throw new AppError(502, "Payment gateway rejected the request");
    }
    res.json({ success: true, data: { url: data.GatewayPageURL } });
  }),
);

/** The posted body is never trusted: the result is confirmed with SSLCommerz. */
const validateSsl = async (body: { tran_id?: string; val_id?: string }) => {
  const { tran_id, val_id } = body;
  const payment = tran_id
    ? await prisma.payment.findUnique({ where: { providerReference: tran_id } })
    : null;
  if (!payment || payment.provider !== "SSLCOMMERZ") return { payment: null, paid: false };
  if (payment.status === "PAID") return { payment, paid: true };
  if (!val_id) return { payment, paid: false };
  const url = new URL("/validator/api/validationserverAPI.php", env().PAYMENT_GATEWAY_URL);
  url.search = new URLSearchParams({
    val_id,
    store_id: env().PAYMENT_STORE_ID!,
    store_passwd: env().PAYMENT_STORE_PASSWORD!,
    format: "json",
  }).toString();
  const check = (await (await fetch(url, { signal: AbortSignal.timeout(20_000) })).json()) as {
    status: string;
    tran_id: string;
    amount: string;
  };
  const paid =
    ["VALID", "VALIDATED"].includes(check.status) &&
    check.tran_id === tran_id &&
    Number(check.amount) === Number(payment.amountBdt);
  if (paid) await markPaid(payment);
  return { payment, paid };
};

router.post(
  "/sslcommerz/success",
  catchAsync(async (req, res) => {
    const { payment, paid } = await validateSsl(req.body);
    res.redirect(303, done(paid, payment?.orderId, paid ? undefined : "validation_failed"));
  }),
);

router.post(
  "/sslcommerz/ipn",
  catchAsync(async (req, res) => {
    await validateSsl(req.body);
    res.json({ received: true });
  }),
);

for (const [name, reason] of [
  ["fail", "payment_failed"],
  ["cancel", "cancelled"],
] as const) {
  router.post(
    `/sslcommerz/${name}`,
    catchAsync(async (req, res) => {
      const { tran_id } = req.body as { tran_id?: string };
      const payment = tran_id
        ? await prisma.payment.findUnique({ where: { providerReference: tran_id } })
        : null;
      if (payment) await markFailed(payment.id);
      res.redirect(303, done(false, payment?.orderId, reason));
    }),
  );
}

router.get(
  "/bkash/callback",
  catchAsync(async (req, res) => {
    const { paymentID, status } = req.query as { paymentID?: string; status?: string };
    const payment = paymentID
      ? await prisma.payment.findUnique({ where: { providerReference: paymentID } })
      : null;
    if (!payment || payment.provider !== "BKASH")
      return res.redirect(303, done(false, undefined, "not_found"));
    if (payment.status === "PAID") return res.redirect(303, done(true, payment.orderId));
    if (status !== "success") {
      await markFailed(payment.id);
      return res.redirect(
        303,
        done(false, payment.orderId, status === "cancel" ? "cancelled" : "payment_failed"),
      );
    }
    // if execute times out the money may still have moved, so ask bKash before failing
    let result = await bkash.execute(paymentID!).catch(() => null);
    if (result?.transactionStatus !== "Completed")
      result = await bkash.query(paymentID!).catch(() => null);
    const paid =
      result?.transactionStatus === "Completed" &&
      Number(result.amount) === Number(payment.amountBdt);
    if (paid) await markPaid(payment);
    else if (result) await markFailed(payment.id);
    return res.redirect(303, done(paid, payment.orderId, paid ? undefined : "validation_failed"));
  }),
);

export const GatewayRoutes = router;
