import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { SupplierService } from "./suppliers.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type {
  ISupplierPayload,
  ISupplierStatusUpdatePayload,
  ISupplierQuery,
} from "./suppliers.interface.js";

const listSuppliers = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await SupplierService.listSuppliers(
    req.query as unknown as ISupplierQuery,
    user.sellerId!,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Suppliers retrieved",
    data: result,
  });
});

const getSupplierById = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await SupplierService.getSupplierById(req.params.id as string, user.sellerId!);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Supplier retrieved",
    data: result,
  });
});

const createSupplier = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await SupplierService.createSupplier(user.sellerId!, req.body as ISupplierPayload);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message: "Supplier created",
    data: result,
  });
});

const updateSupplier = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await SupplierService.updateSupplier(
    req.params.id as string,
    user.sellerId!,
    req.body as ISupplierPayload,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Supplier updated",
    data: result,
  });
});

const updateSupplierStatus = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await SupplierService.updateSupplierStatus(
    req.params.id as string,
    user.sellerId!,
    req.body as ISupplierStatusUpdatePayload,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Supplier status updated",
    data: result,
  });
});

export const SupplierController = {
  listSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  updateSupplierStatus,
};
