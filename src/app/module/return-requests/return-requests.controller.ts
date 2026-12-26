import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { ReturnRequestService } from "./return-requests.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type {
  IReturnRequestPayload,
  IReturnRequestStatusUpdate,
  IReturnRequestQuery,
} from "./return-requests.interface.js";

const listReturnRequests = catchAsync(async (req: Request, res: Response) => {
  const user = req.user;
  const result = await ReturnRequestService.listReturnRequests(
    req.query as unknown as IReturnRequestQuery,
    user?.userId,
    user?.role,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Return requests retrieved",
    data: result,
  });
});

const createReturnRequest = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await ReturnRequestService.createReturnRequest(
    user.userId,
    req.body as IReturnRequestPayload,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message: "Return request created",
    data: result,
  });
});

const updateReturnRequestStatus = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await ReturnRequestService.updateReturnRequestStatus(
    req.params.id as string,
    req.body as IReturnRequestStatusUpdate,
    user.userId,
    user.role === "VENDOR" ? user.sellerId : undefined,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Return request status updated",
    data: result,
  });
});

export const ReturnRequestController = {
  listReturnRequests,
  createReturnRequest,
  updateReturnRequestStatus,
};
