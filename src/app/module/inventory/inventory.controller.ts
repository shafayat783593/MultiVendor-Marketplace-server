import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { InventoryService } from "./inventory.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type { IInventoryPayload, IInventoryQuery } from "./inventory.interface.js";

const listInventory = catchAsync(async (req: Request, res: Response) => {
  const user = req.user;
  const result = await InventoryService.listInventory(
    req.query as unknown as IInventoryQuery,
    user?.userId,
    user?.role,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Inventory retrieved",
    data: result,
  });
});

const getInventoryByProduct = catchAsync(async (req: Request, res: Response) => {
  const user = req.user;
  const result = await InventoryService.getInventoryByProduct(
    req.params.productId as string,
    user?.userId,
    user?.role,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Inventory retrieved",
    data: result,
  });
});

const updateInventory = catchAsync(async (req: Request, res: Response) => {
  const user = req.user;
  const result = await InventoryService.updateInventory(
    req.params.id as string,
    req.body as IInventoryPayload,
    user?.userId,
    user?.role,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Inventory updated",
    data: result,
  });
});

const adjustStock = catchAsync(async (req: Request, res: Response) => {
  const user = req.user;
  const { delta } = req.body as { delta: number };
  const result = await InventoryService.adjustStock(
    req.params.id as string,
    delta,
    user?.userId,
    user?.role,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Stock adjusted",
    data: result,
  });
});

export const InventoryController = {
  listInventory,
  getInventoryByProduct,
  updateInventory,
  adjustStock,
};
