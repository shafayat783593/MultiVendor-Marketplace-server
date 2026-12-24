export interface ISellerAnalytics {
  totalOrders: number;
  totalSalesBdt: string;
  totalOrdersBdt: string;
  totalShippingBdt: string;
  totalQuantity: number;
  orderStatusBreakdown: Record<string, number>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    totalBdt: string;
    status: string;
    createdAt: Date;
  }>;
}

export interface IAdminAnalytics {
  totalOrders: number;
  totalSalesBdt: string;
  totalCustomers: number;
  totalSellers: number;
  totalProducts: number;
  orderStatusBreakdown: Record<string, number>;
  paymentStatusBreakdown: Record<string, number>;
  sellerBreakdown: Array<{
    sellerId: string;
    businessName: string;
    totalSalesBdt: string;
    orderCount: number;
  }>;
  monthlySales: Array<{
    month: string;
    totalSalesBdt: string;
    orderCount: number;
  }>;
}

export interface IAnalyticsQuery {
  page?: string;
  limit?: string;
  startDate?: string;
  endDate?: string;
}
