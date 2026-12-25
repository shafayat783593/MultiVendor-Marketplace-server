import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { auth } from "../../middleware/auth.js";
import { Role } from "@prisma/client";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";

const env = process.env;
const front = env.FRONTEND_URL ?? "http://localhost:3000";
const self = env.BACKEND_URL ?? "http://localhost:4000";
const base = `${self}/api/v1/gateway`;
const router = Router();

router.post("/init/:orderId", auth(Role.CUSTOMER), catchAsync(async (req, res) => {
  const order = await prisma.order.findUnique({ where: { id: req.params.orderId as string }, include: { customer: true } });
  if (!order || order.customerId !== req.user!.userId) throw new AppError(404, "Order not found");
  if (order.paymentMethod !== "ONLINE_GATEWAY" || order.status !== "PENDING" || order.paymentStatus !== "PENDING") {
    throw new AppError(400, "This order cannot be paid online");
  }
  if (Date.now() - order.createdAt.getTime() > 30 * 60 * 1000) throw new AppError(400, "Payment window expired");
  const tranId = `${order.orderNumber}-${Date.now()}`;
  await prisma.payment.create({ data: { orderId: order.id, method: "ONLINE_GATEWAY", amountBdt: order.totalBdt, provider: "SSLCOMMERZ", providerReference: tranId, expiredAt: new Date(order.createdAt.getTime() + 30 * 60 * 1000) } });
  const reply = await fetch(env.PAYMENT_GATEWAY_URL!, { method: "POST", body: new URLSearchParams({
    store_id: env.PAYMENT_STORE_ID!, store_passwd: env.PAYMENT_STORE_PASSWORD!,
    total_amount: String(order.totalBdt), currency: "BDT", tran_id: tranId,
    success_url: `${base}/callback`, fail_url: `${base}/callback`, cancel_url: `${base}/callback`, ipn_url: `${base}/callback`,
    cus_name: order.customer.fullName, cus_email: order.customer.email, cus_phone: order.customer.phone ?? "01700000000",
    cus_add1: order.shippingAddress, cus_city: "Dhaka", cus_country: "Bangladesh",
    shipping_method: "NO", product_name: order.orderNumber, product_category: "general", product_profile: "general",
  }) });
  const data = (await reply.json()) as { GatewayPageURL?: string };
  if (!data.GatewayPageURL) throw new AppError(502, "Payment gateway rejected the request");
  res.json({ success: true, data: { url: data.GatewayPageURL } });
}));

// The posted body is never trusted: the result is confirmed with the gateway.
router.post("/callback", catchAsync(async (req, res) => {
  const { tran_id, val_id } = req.body as { tran_id?: string; val_id?: string };
  const payment = tran_id ? await prisma.payment.findUnique({ where: { providerReference: tran_id } }) : null;
  let paid = payment?.status === "PAID";
  if (payment?.status === "PENDING" && val_id) {
    const url = new URL("/validator/api/validationserverAPI.php", env.PAYMENT_GATEWAY_URL);
    url.search = new URLSearchParams({ val_id, store_id: env.PAYMENT_STORE_ID!, store_passwd: env.PAYMENT_STORE_PASSWORD!, format: "json" }).toString();
    const check = (await (await fetch(url)).json()) as { status: string; tran_id: string; amount: string };
    if (["VALID", "VALIDATED"].includes(check.status) && check.tran_id === tran_id && Number(check.amount) === Number(payment.amountBdt)) {
      await prisma.$transaction(async (tx) => {
        const first = await tx.payment.updateMany({ where: { id: payment.id, status: "PENDING" }, data: { status: "PAID", paidAt: new Date() } });
        if (first.count) await tx.order.update({ where: { id: payment.orderId }, data: { paymentStatus: "PAID" } });
      });
      paid = true;
    }
  }
  res.redirect(303, `${front}/customer/orders?payment=${paid ? "success" : "failed"}`);
}));

export const GatewayRoutes = router;
