import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { SellerOrderService } from "./seller-orders.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type { ISellerOrderQuery, ISellerOrderStatusUpdate } from "./seller-orders.interface.js";

const listSellerOrders = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await SellerOrderService.listSellerOrders(
    req.query as unknown as ISellerOrderQuery,
    user.sellerId!,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Seller orders retrieved",
    data: result,
  });
});

const getSellerOrderById = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await SellerOrderService.getSellerOrderById(
    req.params.id as string,
    user.sellerId!,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Seller order retrieved",
    data: result,
  });
});

const updateSellerOrderStatus = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await SellerOrderService.updateSellerOrderStatus(
    req.params.id as string,
    user.sellerId!,
    req.body as ISellerOrderStatusUpdate,
    user.userId,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Seller order status updated",
    data: result,
  });
});

export const SellerOrderController = {
  listSellerOrders,
  getSellerOrderById,
  updateSellerOrderStatus,
};
