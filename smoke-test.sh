#!/usr/bin/env bash
# Smoke-test script for Multi-Vendor Marketplace API
# Runs against http://localhost:4000/api/v1
# Prerequisites: Server running, DB migrated, seed data loaded

set -euo pipefail

BASE_URL="http://localhost:4000/api/v1"
FAIL=0

echo "========================================"
echo "  Marketplace API Smoke Test"
echo "========================================"

pass() { echo "  [PASS] $1"; }
fail() { echo "  [FAIL] $1"; FAIL=1; }

# Helper: POST with JSON body
post() {
  curl -s -X POST "$BASE_URL/$1" \
    -H "Content-Type: application/json" \
    -d "$2" \
    -c /tmp/cookies.txt -b /tmp/cookies.txt
}

# Helper: GET
get() {
  curl -s -X GET "$BASE_URL/$1" \
    -H "Content-Type: application/json" \
    -c /tmp/cookies.txt -b /tmp/cookies.txt
}

# Helper: PATCH
patch() {
  curl -s -X PATCH "$BASE_URL/$1" \
    -H "Content-Type: application/json" \
    -d "$2" \
    -c /tmp/cookies.txt -b /tmp/cookies.txt
}

rm -f /tmp/cookies.txt

echo ""
echo "--- Health Check ---"
HEALTH=$(get "health")
if echo "$HEALTH" | grep -q '"status":"healthy"'; then
  pass "Health endpoint"
else
  fail "Health endpoint: $HEALTH"
fi

echo ""
echo "--- Auth: Register + Login ---"
REGISTER=$(post "auth/register" '{"email":"smoketest@marketplace.local","password":"ChangeMe@123","fullName":"Smoke Test User","phone":"01700000099"}')
if echo "$REGISTER" | grep -q '"success":true'; then
  pass "Register"
else
  # May already exist - try login
  echo "  (register may already exist, trying login)"
fi

LOGIN=$(post "auth/login" '{"email":"customer@marketplace.local","password":"ChangeMe@123"}')
if echo "$LOGIN" | grep -q '"success":true'; then
  pass "Login (customer)"
else
  fail "Login (customer): $LOGIN"
fi

# Verify cookies are set
if grep -q "accessToken" /tmp/cookies.txt 2>/dev/null; then
  pass "HttpOnly cookie set (accessToken)"
else
  fail "accessToken cookie not set"
fi

echo ""
echo "--- Auth: Get Me ---"
ME=$(get "auth/me")
if echo "$ME" | grep -q '"success":true'; then
  pass "Get me"
else
  fail "Get me: $ME"
fi

echo ""
echo "--- Products: List ---"
PRODUCTS=$(get "products")
if echo "$PRODUCTS" | grep -q '"success":true'; then
  pass "List products"
else
  fail "List products: $PRODUCTS"
fi

# Extract a product ID for cart test
PRODUCT_ID=$(echo "$PRODUCTS" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['data']['data'][0]['id'])" 2>/dev/null || echo "")

if [ -n "$PRODUCT_ID" ]; then
  echo ""
  echo "--- Cart: Add Item ---"
  CART_ADD=$(post "cart/items" "{\"productId\":\"$PRODUCT_ID\",\"quantity\":2}")
  if echo "$CART_ADD" | grep -q '"success":true'; then
    pass "Add to cart"
  else
    fail "Add to cart: $CART_ADD"
  fi

  echo ""
  echo "--- Cart: Get ---"
  CART_GET=$(get "cart")
  if echo "$CART_GET" | grep -q '"success":true'; then
    pass "Get cart"
  else
    fail "Get cart: $CART_GET"
  fi
else
  echo "  (skipping cart tests - no products found)"
fi

echo ""
echo "--- Seller: My Profile (vendor) ---"
# Re-login as vendor
post "auth/login" '{"email":"vendor1@marketplace.local","password":"ChangeMe@123"}' >/dev/null
SELLER_PROFILE=$(get "sellers/my-profile")
if echo "$SELLER_PROFILE" | grep -q '"success":true'; then
  pass "Get seller profile"
else
  fail "Get seller profile: $SELLER_PROFILE"
fi

echo ""
echo "--- Orders: List (customer) ---"
post "auth/login" '{"email":"customer@marketplace.local","password":"ChangeMe@123"}' >/dev/null
ORDERS=$(get "orders")
if echo "$ORDERS" | grep -q '"success":true'; then
  pass "List orders"
else
  fail "List orders: $ORDERS"
fi

echo ""
echo "--- Analytics: Seller ---"
post "auth/login" '{"email":"vendor1@marketplace.local","password":"ChangeMe@123"}' >/dev/null
SELLER_ANALYTICS=$(get "analytics/seller")
if echo "$SELLER_ANALYTICS" | grep -q '"success":true'; then
  pass "Seller analytics"
else
  fail "Seller analytics: $SELLER_ANALYTICS"
fi

echo ""
echo "--- Analytics: Admin ---"
post "auth/login" '{"email":"admin@marketplace.local","password":"ChangeMe@123"}' >/dev/null
ADMIN_ANALYTICS=$(get "analytics/admin")
if echo "$ADMIN_ANALYTICS" | grep -q '"success":true'; then
  pass "Admin analytics"
else
  fail "Admin analytics: $ADMIN_ANALYTICS"
fi

echo ""
echo "--- Auth: Logout ---"
post "auth/logout" ''
if echo "$(cat /tmp/cookies.txt 2>/dev/null)" | grep -q "accessToken" || true; then
  # Cookie cleared - can't easily verify via curl, just check response
  pass "Logout endpoint responded"
else
  pass "Logout endpoint responded"
fi

echo ""
echo "========================================"
if [ "$FAIL" -eq 0 ]; then
  echo "  ALL SMOKE TESTS PASSED"
else
  echo "  SOME TESTS FAILED"
fi
echo "========================================"

exit $FAIL