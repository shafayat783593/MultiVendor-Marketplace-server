import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { ReturnStatusHistoryService } from "./return-status-history.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type { IReturnStatusHistoryQuery } from "./return-status-history.interface.js";

const listReturnStatusHistory = catchAsync(async (req: Request, res: Response) => {
  const result = await ReturnStatusHistoryService.listReturnStatusHistory(
    req.query as unknown as IReturnStatusHistoryQuery,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Return status history retrieved",
    data: result,
  });
});

export const ReturnStatusHistoryController = {
  listReturnStatusHistory,
};
