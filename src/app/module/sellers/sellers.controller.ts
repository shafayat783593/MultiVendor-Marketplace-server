import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { SellerService } from "./sellers.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type {
  ISellerProfilePayload,
  ISellerStatusUpdatePayload,
  ISellerQuery,
} from "./sellers.interface.js";

const listSellers = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await SellerService.listSellers(
    req.query as unknown as ISellerQuery,
    user.userId,
    user.role,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Sellers retrieved",
    data: result,
  });
});

const getSellerById = catchAsync(async (req: Request, res: Response) => {
  const result = await SellerService.getSellerById(req.params.id as string);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Seller retrieved",
    data: result,
  });
});

const getMyProfile = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await SellerService.getMyProfile(user.userId);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "My seller profile retrieved",
    data: result,
  });
});

const updateMyProfile = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await SellerService.updateMyProfile(
    user.userId,
    req.body as ISellerProfilePayload,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Seller profile updated",
    data: result,
  });
});

const updateSellerStatus = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await SellerService.updateSellerStatus(
    req.params.id as string,
    req.body as ISellerStatusUpdatePayload,
    user.userId,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Seller status updated",
    data: result,
  });
});

export const SellerController = {
  listSellers,
  getSellerById,
  getMyProfile,
  updateMyProfile,
  updateSellerStatus,
};
