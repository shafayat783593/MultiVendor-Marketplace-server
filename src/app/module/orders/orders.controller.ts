import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { OrderService } from "./orders.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type { IOrderPayload, IOrderQuery } from "./orders.interface.js";

const listOrders = catchAsync(async (req: Request, res: Response) => {
  const user = req.user;
  const result = await OrderService.listOrders(
    req.query as unknown as IOrderQuery,
    user?.userId,
    user?.role,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Orders retrieved",
    data: result,
  });
});

const getOrderById = catchAsync(async (req: Request, res: Response) => {
  const user = req.user;
  const result = await OrderService.getOrderById(req.params.id as string, user?.userId, user?.role);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Order retrieved",
    data: result,
  });
});

const createOrder = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await OrderService.createOrder(user.userId, req.body as IOrderPayload);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message: "Order created",
    data: result,
  });
});

const cancelOrder = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await OrderService.cancelOrder(req.params.id as string, user.userId);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Order cancelled",
    data: result,
  });
});

export const OrderController = {
  listOrders,
  getOrderById,
  createOrder,
  cancelOrder,
};
