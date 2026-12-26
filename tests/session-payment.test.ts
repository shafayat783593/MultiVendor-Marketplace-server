import "dotenv/config";
import { describe, expect, it } from "vitest";
import { prisma } from "../src/app/lib/prisma.js";
import { PaymentService } from "../src/app/module/payments/payments.service.js";

// Creates real records: run only against a throwaway database.
const api = process.env.TEST_API_URL;
const run = Date.now();

const call = async (cookie: string, method: string, path: string, body?: object) => {
  const res = await fetch(api + path, {
    method,
    redirect: "manual",
    headers: { "Content-Type": "application/json", cookie },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json: any = await res.json().catch(() => ({}));
  const set = res.headers.getSetCookie();
  return {
    status: res.status,
    data: json.data,
    raw: JSON.stringify(json),
    set,
    location: res.headers.get("location"),
    cookies: set.map((c) => c.split(";")[0]).join("; "),
  };
};
const account = async (name: string) => {
  const email = `${name}${run}@test.com`;
  return {
    email,
    cookie: (
      await call("", "POST", "/auth/register", { email, password: "Passw0rd!23", fullName: name })
    ).cookies,
  };
};

describe.skipIf(!api)("session, vendor approval and payment", () => {
  it("clears cookies and revokes tokens on logout, even with a bad access token", async () => {
    const { cookie } = await account("logout");
    const expired = await call("accessToken=garbage", "POST", "/auth/logout");
    expect(expired.status).toBe(200);
    expect(expired.set.join()).toContain("accessToken=;");
    await call(cookie, "POST", "/auth/logout");
    expect((await call(cookie, "GET", "/auth/me")).status).toBe(401);
    expect((await call(cookie, "POST", "/auth/refresh-token")).status).toBe(401);
  });

  it("runs apply, reject, re-apply, approve without a new login and hides password hashes", async () => {
    const admin = await account("boss");
    await prisma.user.update({ where: { email: admin.email }, data: { role: "ADMIN" } });
    const applicant = await account("seller");
    const form = {
      businessName: "Shop",
      ownerName: "Owner",
      businessType: "INDIVIDUAL",
      description: "We sell audio accessories in Chattogram.",
      phone: "01712345678",
      email: applicant.email,
      address: "GEC circle",
      district: "Chattogram",
      postalCode: "4000",
      nidNumber: "1234567890",
      tradeLicenseNo: "TL-9",
      productCategories: ["Audio"],
      yearsInBusiness: 2,
    };
    expect(
      (await call(applicant.cookie, "POST", "/sellers/apply", { businessName: "Shop" })).status,
    ).toBe(400);
    const first = await call(applicant.cookie, "POST", "/sellers/apply", form);
    expect(first.status).toBe(201);
    const status = `/sellers/${first.data.id}/status`;
    expect((await call(admin.cookie, "PATCH", status, { status: "REJECTED" })).status).toBe(400);
    expect(
      (
        await call(admin.cookie, "PATCH", status, {
          status: "REJECTED",
          rejectionReason: "Licence unreadable",
        })
      ).status,
    ).toBe(200);
    expect((await call(applicant.cookie, "POST", "/sellers/apply", form)).status).toBe(201);
    const approved = await call(admin.cookie, "PATCH", status, { status: "APPROVED" });
    expect(approved.raw).not.toContain("passwordHash");
    const me = await call(applicant.cookie, "GET", "/auth/me");
    expect(me.data.role).toBe("VENDOR");
    expect(me.raw).not.toContain("passwordHash");
    expect((await call(admin.cookie, "GET", "/sellers")).raw).not.toContain("passwordHash");
  });

  it("rejects negative cart quantities and releases unpaid online orders", async () => {
    const buyer = await account("buyer");
    const product = await prisma.product.findFirstOrThrow({
      where: {
        status: "ACTIVE",
        seller: { status: "APPROVED" },
        inventory: { physicalQuantity: { gt: 2 } },
      },
      include: { inventory: true },
    });
    await call(buyer.cookie, "POST", "/cart/items", { productId: product.id, quantity: 1 });
    expect(
      (await call(buyer.cookie, "PATCH", `/cart/items/${product.id}`, { quantity: -5 })).status,
    ).toBe(400);
    const order = await call(buyer.cookie, "POST", "/orders", {
      paymentMethod: "ONLINE_GATEWAY",
      shipping: {
        name: "Test Buyer",
        phone: "01712345678",
        district: "Chattogram",
        upazila: "Patiya",
        address: "House 1, Road 2",
      },
    });
    expect(order.status).toBe(201);

    // a forged success post must not mark anything paid
    await prisma.payment.create({
      data: {
        orderId: order.data.id,
        method: "ONLINE_GATEWAY",
        amountBdt: order.data.totalBdt ?? 1,
        provider: "SSLCOMMERZ",
        providerReference: `T${run}`,
      },
    });
    const forged = await call("", "POST", "/gateway/sslcommerz/success", { tran_id: `T${run}` });
    expect(forged.location).toContain("/payment/failed");

    await prisma.order.update({
      where: { id: order.data.id },
      data: { createdAt: new Date(Date.now() - 3_600_000) },
    });
    await PaymentService.expirePendingOnlinePayments();
    const after = await prisma.order.findUniqueOrThrow({ where: { id: order.data.id } });
    const stock = await prisma.inventory.findUniqueOrThrow({ where: { productId: product.id } });
    expect(after.status).toBe("EXPIRED");
    expect(stock.reservedQuantity).toBe(product.inventory!.reservedQuantity);
  });
});
