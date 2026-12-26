import { describe, expect, it } from "vitest";

// Run against a running server: TEST_API_URL=http://localhost:4000/api/v1 npm test
const api = process.env.TEST_API_URL;

describe.skipIf(!api)("access control", () => {
  it.each([
    ["GET", "/users/customers"],
    ["POST", "/users/admins"],
    ["GET", "/orders"],
    ["GET", "/cart"],
    ["POST", "/payments"],
    ["PUT", "/storefront/settings"],
    ["PATCH", "/return-requests/x/status"],
  ])("rejects anonymous %s %s", async (method, path) => {
    expect((await fetch(api + path, { method })).status).toBe(401);
  });
  it("shows only active products to guests", async () => {
    const body = (await (await fetch(api + "/products")).json()) as {
      data: { data: { status: string }[] };
    };
    expect(body.data.data.every((p) => p.status === "ACTIVE")).toBe(true);
  });
});
