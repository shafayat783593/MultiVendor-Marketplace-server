import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { OrderItemService } from "./order-items.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type { IOrderItemQuery } from "./order-items.interface.js";

const listOrderItems = catchAsync(async (req: Request, res: Response) => {
  const result = await OrderItemService.listOrderItems(
    req.query as unknown as IOrderItemQuery,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Order items retrieved",
    data: result,
  });
});

const getOrderItemById = catchAsync(async (req: Request, res: Response) => {
  const user = req.user;
  const result = await OrderItemService.getOrderItemById(
    req.params.id as string,
    user?.userId,
    user?.role,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Order item retrieved",
    data: result,
  });
});

export const OrderItemController = {
  listOrderItems,
  getOrderItemById,
};
