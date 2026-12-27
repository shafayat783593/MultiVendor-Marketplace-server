import { prisma } from "../../lib/prisma.js";
import type { IAnalyticsQuery } from "./analytics.interface.js";

const getSellerAnalytics = async (sellerId: string, query: IAnalyticsQuery) => {
  const where: any = { sellerId };

  if (query.startDate) where.createdAt = { gte: new Date(query.startDate) };
  if (query.endDate) {
    where.createdAt = {
      ...(where.createdAt as object),
      lte: new Date(query.endDate),
    };
  }

  const [sellerOrders, orderStats] = await Promise.all([
    prisma.sellerOrder.findMany({
      where,
      include: {
        items: true,
        order: { include: { customer: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.sellerOrder.groupBy({
      by: ["status"],
      where,
      _count: { status: true },
    }),
  ]);

  const totalSales = sellerOrders.reduce((sum, so) => {
    return sum + Number(so.totalBdt);
  }, 0);

  const totalShipping = sellerOrders.reduce((sum, so) => {
    return sum + Number(so.shippingFeeBdt);
  }, 0);

  const orderStatusBreakdown: Record<string, number> = {};
  orderStats.forEach((s) => {
    orderStatusBreakdown[s.status] = s._count.status;
  });

  const totalQuantity = sellerOrders.reduce((sum, so) => {
    return sum + so.items.reduce((itemSum, item) => itemSum + item.quantity, 0);
  }, 0);

  const recentOrders = sellerOrders.slice(0, 10).map((so) => ({
    id: so.id,
    orderNumber: so.order.orderNumber,
    totalBdt: so.totalBdt,
    status: so.status,
    createdAt: so.createdAt,
  }));

  return {
    totalOrders: sellerOrders.length,
    totalSalesBdt: String(totalSales.toFixed(2)),
    totalOrdersBdt: String(totalSales.toFixed(2)),
    totalShippingBdt: String(totalShipping.toFixed(2)),
    totalQuantity,
    orderStatusBreakdown,
    recentOrders,
  };
};

const getAdminAnalytics = async (query: IAnalyticsQuery) => {
  const where: any = {};

  if (query.startDate) where.createdAt = { gte: new Date(query.startDate) };
  if (query.endDate) {
    where.createdAt = {
      ...(where.createdAt as object),
      lte: new Date(query.endDate),
    };
  }

  const [allOrders, orderStats, paymentStats, sellerStats] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        customer: true,
        sellerOrders: true,
        payments: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.groupBy({
      by: ["status"],
      where,
      _count: { status: true },
    }),
    prisma.payment.groupBy({
      by: ["status"],
      where,
      _count: { status: true },
    }),
    prisma.sellerProfile.findMany({
      include: {
        sellerOrders: {
          where: {
            ...where,
            status: { not: "CANCELLED" },
            order: { status: { notIn: ["CANCELLED", "EXPIRED"] } },
          },
        },
      },
    }),
  ]);

  // cancelled and expired orders never brought in money
  const soldOrders = allOrders.filter((o) => o.status !== "CANCELLED" && o.status !== "EXPIRED");
  const totalSales = soldOrders.reduce((sum, o) => {
    return sum + Number(o.totalBdt);
  }, 0);

  const orderStatusBreakdown: Record<string, number> = {};
  orderStats.forEach((s) => {
    orderStatusBreakdown[s.status] = s._count.status;
  });

  const paymentStatusBreakdown: Record<string, number> = {};
  paymentStats.forEach((s) => {
    paymentStatusBreakdown[s.status] = s._count.status;
  });

  const sellerBreakdown = sellerStats.map((seller) => {
    const sales = seller.sellerOrders.reduce((sum, so) => {
      return sum + Number(so.totalBdt);
    }, 0);
    return {
      sellerId: seller.id,
      businessName: seller.businessName,
      totalSalesBdt: String(sales.toFixed(2)),
      orderCount: seller.sellerOrders.length,
    };
  });

  // Monthly sales aggregation
  const monthlyMap = new Map<string, { total: number; count: number }>();
  soldOrders.forEach((o) => {
    const month = o.createdAt.toISOString().substring(0, 7); // YYYY-MM
    const existing = monthlyMap.get(month) || { total: 0, count: 0 };
    existing.total += Number(o.totalBdt);
    existing.count += 1;
    monthlyMap.set(month, existing);
  });

  const monthlySales = Array.from(monthlyMap.entries())
    .map(([month, data]) => ({
      month,
      totalSalesBdt: String(data.total.toFixed(2)),
      orderCount: data.count,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));

  const uniqueCustomers = new Set(allOrders.map((o) => o.customerId)).size;

  return {
    totalOrders: allOrders.length,
    totalSalesBdt: String(totalSales.toFixed(2)),
    totalCustomers: uniqueCustomers,
    totalSellers: await prisma.sellerProfile.count(),
    activeSellers: sellerStats.filter((s) => s.status === "APPROVED").length,
    totalProducts: await prisma.product.count(),
    orderStatusBreakdown,
    paymentStatusBreakdown,
    sellerBreakdown,
    monthlySales,
  };
};

export const AnalyticsService = {
  getSellerAnalytics,
  getAdminAnalytics,
};
