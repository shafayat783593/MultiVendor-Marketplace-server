import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { StockMovementService } from "./stock-movements.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type { IStockMovementPayload, IStockMovementQuery } from "./stock-movements.interface.js";

const listStockMovements = catchAsync(async (req: Request, res: Response) => {
  const result = await StockMovementService.listStockMovements(
    req.query as unknown as IStockMovementQuery,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Stock movements retrieved",
    data: result,
  });
});

const createStockMovement = catchAsync(async (req: Request, res: Response) => {
  const user = req.user;
  const result = await StockMovementService.createStockMovement(
    req.body as IStockMovementPayload,
    user?.userId || undefined,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message: "Stock movement created",
    data: result,
  });
});

const getMovementsByProduct = catchAsync(async (req: Request, res: Response) => {
  const result = await StockMovementService.getMovementsByProduct(req.params.productId as string);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Stock movements for product retrieved",
    data: result,
  });
});

export const StockMovementController = {
  listStockMovements,
  createStockMovement,
  getMovementsByProduct,
};
