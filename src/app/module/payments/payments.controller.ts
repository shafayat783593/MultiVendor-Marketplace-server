import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { PaymentService } from "./payments.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type { IPaymentPayload, IPaymentQuery } from "./payments.interface.js";

const listPayments = catchAsync(async (req: Request, res: Response) => {
  const user = req.user;
  const result = await PaymentService.listPayments(
    req.query as unknown as IPaymentQuery,
    user?.userId,
    user?.role,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Payments retrieved",
    data: result,
  });
});

const createPayment = catchAsync(async (req: Request, res: Response) => {
  const result = await PaymentService.createPayment(req.body as IPaymentPayload);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message: "Payment created",
    data: result,
  });
});

const updatePaymentStatus = catchAsync(async (req: Request, res: Response) => {
  const { status, providerReference } = req.body as {
    status: string;
    providerReference?: string;
  };
  const result = await PaymentService.updatePaymentStatus(
    req.params.id as string,
    status as any,
    providerReference,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Payment status updated",
    data: result,
  });
});

const getPaymentByOrder = catchAsync(async (req: Request, res: Response) => {
  const user = req.user;
  const result = await PaymentService.getPaymentByOrder(
    req.params.orderId as string,
    user?.userId,
    user?.role,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Payments for order retrieved",
    data: result,
  });
});

const expirePendingOnlinePayments = catchAsync(async (_req: Request, res: Response) => {
  const result = await PaymentService.expirePendingOnlinePayments();
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Expired pending online payments processed",
    data: result,
  });
});

export const PaymentController = {
  listPayments,
  createPayment,
  updatePaymentStatus,
  getPaymentByOrder,
  expirePendingOnlinePayments,
};
