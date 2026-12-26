import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { AuditLogService } from "./audit-logs.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type { IAuditLogQuery } from "./audit-logs.interface.js";

const listAuditLogs = catchAsync(async (req: Request, res: Response) => {
  const result = await AuditLogService.listAuditLogs(req.query as unknown as IAuditLogQuery);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Audit logs retrieved",
    data: result,
  });
});

const createAuditLog = catchAsync(async (req: Request, res: Response) => {
  const user = req.user;
  const data: {
    actorId?: string;
    action: string;
    entityType: string;
    entityId: string;
    metadata?: unknown;
  } = {
    action: req.body.action,
    entityType: req.body.entityType,
    entityId: req.body.entityId,
    metadata: req.body.metadata,
  };
  if (user?.userId) {
    data.actorId = user.userId;
  }
  const result = await AuditLogService.createAuditLog(data);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message: "Audit log created",
    data: result,
  });
});

export const AuditLogController = {
  listAuditLogs,
  createAuditLog,
};
