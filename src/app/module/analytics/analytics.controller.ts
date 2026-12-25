import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { AnalyticsService } from "./analytics.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type { IAnalyticsQuery } from "./analytics.interface.js";

const getSellerAnalytics = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await AnalyticsService.getSellerAnalytics(
    user.sellerId!,
    req.query as unknown as IAnalyticsQuery,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Seller analytics retrieved",
    data: result,
  });
});

const getAdminAnalytics = catchAsync(async (req: Request, res: Response) => {
  const result = await AnalyticsService.getAdminAnalytics(
    req.query as unknown as IAnalyticsQuery,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Admin analytics retrieved",
    data: result,
  });
});

export const AnalyticsController = {
  getSellerAnalytics,
  getAdminAnalytics,
};
