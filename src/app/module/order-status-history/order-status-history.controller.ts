import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { OrderStatusHistoryService } from "./order-status-history.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type { IOrderStatusHistoryQuery } from "./order-status-history.interface.js";

const listOrderStatusHistory = catchAsync(async (req: Request, res: Response) => {
  const result = await OrderStatusHistoryService.listOrderStatusHistory(
    req.query as unknown as IOrderStatusHistoryQuery,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Order status history retrieved",
    data: result,
  });
});

export const OrderStatusHistoryController = {
  listOrderStatusHistory,
};
