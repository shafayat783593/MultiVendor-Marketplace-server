import "dotenv/config";
import { describe, expect, it } from "vitest";
import { prisma } from "../src/app/lib/prisma.js";

// Creates real records: run only against a throwaway database.
const api = process.env.TEST_API_URL;
const run = Date.now();

const call = async (cookie: string, method: string, path: string, body?: object) => {
  const res = await fetch(api + path, {
    method,
    headers: { "Content-Type": "application/json", cookie },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json: any = await res.json().catch(() => ({}));
  if (res.status >= 500) console.log(method, path, json.message);
  return {
    status: res.status,
    data: json.data,
    message: json.message,
    cookies: res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; "),
  };
};
const ok = async (...args: Parameters<typeof call>) => {
  const r = await call(...args);
  expect(r.status, `${args[1]} ${args[2]}: ${r.message}`).toBeLessThan(300);
  return r.data;
};
const login = async (email: string) =>
  (await call("", "POST", "/auth/login", { email, password: "Passw0rd!23" })).cookies;
const register = async (name: string) => {
  const email = `${name}${run}@test.com`;
  await ok("", "POST", "/auth/register", { email, password: "Passw0rd!23", fullName: name });
  return email;
};

describe.skipIf(!api)("release gate", () => {
  it("runs the whole marketplace scenario", async () => {
    const adminEmail = await register("admin");
    await prisma.user.update({ where: { email: adminEmail }, data: { role: "SUPER_ADMIN" } });
    const admin = await login(adminEmail);
    const category = await ok(admin, "POST", "/categories", {
      name: `Cat ${run}`,
      slug: `cat-${run}`,
    });

    const sellers: { cookie: string; product: any }[] = [];
    for (const name of ["sellera", "sellerb"]) {
      const email = await register(name);
      const applicant = await login(email);
      const profile = await ok(applicant, "POST", "/sellers/apply", {
        businessName: name,
        ownerName: name,
        businessType: "INDIVIDUAL",
        description: "Test shop selling accessories and audio gear.",
        phone: "01712345678",
        email,
        address: "Dhaka road 1",
        district: "Dhaka",
        postalCode: "1212",
        nidNumber: "1234567890",
        tradeLicenseNo: "TL-1",
        productCategories: ["Audio"],
        yearsInBusiness: 1,
      });
      await ok(admin, "PATCH", `/sellers/${profile.id}/status`, { status: "APPROVED" });
      const cookie = await login(email);
      const product = await ok(cookie, "POST", "/products", {
        name: `${name} item`,
        slug: `${name}-${run}`,
        sku: `${name}-${run}`,
        priceBdt: "100",
        description: "A test product for sale",
        categoryId: category.id,
        status: "ACTIVE",
      });
      const stock = await ok(cookie, "GET", `/inventory/product/${product.id}`);
      await ok(cookie, "PATCH", `/inventory/${stock.id}/adjust-stock`, { delta: 1 });
      sellers.push({ cookie, product });
    }

    const buyers = [await login(await register("buyera")), await login(await register("buyerb"))];
    for (const b of buyers)
      for (const s of sellers)
        await ok(b, "POST", "/cart/items", { productId: s.product.id, quantity: 1 });
    // two checkouts race for the last unit: only one may win
    const results = await Promise.all(
      buyers.map((b) =>
        call(b, "POST", "/orders", {
          shipping: {
            name: "Test Buyer",
            phone: "01712345678",
            district: "Dhaka",
            upazila: "Mirpur",
            address: "House 1, Road 2",
          },
          paymentMethod: "COD",
        }),
      ),
    );
    expect(results.filter((r) => r.status < 300)).toHaveLength(1);
    const winner = results.findIndex((r) => r.status < 300);
    const buyer = buyers[winner]!;
    const order = await ok(buyer, "GET", `/orders/${results[winner]!.data.id}`);
    expect(order.sellerOrders).toHaveLength(2);

    const [a, b] = sellers;
    const listA = (await ok(a!.cookie, "GET", "/seller-orders")).data;
    expect(listA).toHaveLength(1);
    const own = listA[0];
    expect(
      (await call(b!.cookie, "PATCH", `/seller-orders/${own.id}/status`, { status: "CONFIRMED" }))
        .status,
    ).toBeGreaterThanOrEqual(400);
    expect(
      (await call(b!.cookie, "GET", `/seller-orders/${own.id}`)).status,
    ).toBeGreaterThanOrEqual(400);

    for (const status of ["CONFIRMED", "PROCESSING", "SHIPPED"])
      await ok(a!.cookie, "PATCH", `/seller-orders/${own.id}/status`, { status });
    await ok(a!.cookie, "POST", "/shipments", {
      sellerOrderId: own.id,
      carrierName: "Courier",
      trackingReference: `T${run}`,
    });
    await ok(a!.cookie, "PATCH", `/seller-orders/${own.id}/status`, { status: "DELIVERED" });
    expect((await ok(buyer, "GET", `/orders/${order.id}`)).status).toBe("PARTIALLY_FULFILLED");

    const item = (await ok(a!.cookie, "GET", "/seller-orders")).data[0].items[0];
    const ret = await ok(buyer, "POST", "/return-requests", {
      sellerOrderId: own.id,
      orderItemId: item.id,
      quantity: 1,
      reason: "Damaged box",
    });
    const path = `/return-requests/${ret.id}/status`;
    expect((await call(b!.cookie, "PATCH", path, { status: "APPROVED" })).status).toBe(403);
    expect((await call(buyer, "PATCH", path, { status: "APPROVED" })).status).toBe(403);
    await ok(admin, "PATCH", path, { status: "APPROVED" });
    for (const status of ["RECEIVED", "COMPLETED"])
      await ok(a!.cookie, "PATCH", path, {
        status,
        isResellable: true,
      });
    const after = await ok(a!.cookie, "GET", `/inventory/product/${a!.product.id}`);
    expect(after.physicalQuantity - after.reservedQuantity).toBe(1);

    await ok(a!.cookie, "GET", "/analytics/seller");
    const before = await ok(admin, "GET", "/analytics/admin");
    expect(before.activeSellers).toBeGreaterThanOrEqual(2);
    expect((await call(admin, "DELETE", `/categories/${category.id}`)).status).toBe(409);

    // a cancelled order stays in the order count but leaves the revenue
    await prisma.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } });
    const cancelled = await ok(admin, "GET", "/analytics/admin");
    expect(cancelled.totalOrders).toBe(before.totalOrders);
    expect(Number(before.totalSalesBdt) - Number(cancelled.totalSalesBdt)).toBeCloseTo(
      Number(order.totalBdt),
    );

    const site = { supportEmail: "help@test.com", supportPhone: "01712345678", address: "" };
    expect((await call(buyer, "PUT", "/storefront/settings", site)).status).toBe(403);
    expect(
      (await call(admin, "PUT", "/storefront/settings", { ...site, supportEmail: "x" })).status,
    ).toBe(400);
    await ok(admin, "PUT", "/storefront/settings", site);
    expect(await ok("", "GET", "/storefront/settings")).toEqual(site);
  }, 60_000);
});
