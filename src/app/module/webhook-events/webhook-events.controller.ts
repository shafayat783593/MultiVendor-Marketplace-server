import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { WebhookEventService } from "./webhook-events.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type { IWebhookEventPayload, IWebhookEventQuery } from "./webhook-events.interface.js";

const listWebhookEvents = catchAsync(async (req: Request, res: Response) => {
  const result = await WebhookEventService.listWebhookEvents(
    req.query as unknown as IWebhookEventQuery,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Webhook events retrieved",
    data: result,
  });
});

const createWebhookEvent = catchAsync(async (req: Request, res: Response) => {
  const result = await WebhookEventService.createWebhookEvent(req.body as IWebhookEventPayload);
  // If event already existed, return 200 (idempotent) instead of 201
  const isDuplicate = result.processedAt !== undefined;
  sendResponse(res, {
    success: true,
    statusCode: isDuplicate ? httpStatus.OK : httpStatus.CREATED,
    message: isDuplicate ? "Webhook event already processed (idempotent)" : "Webhook event created",
    data: result,
  });
});

const markProcessed = catchAsync(async (req: Request, res: Response) => {
  const result = await WebhookEventService.markProcessed(req.params.id as string);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Webhook event marked as processed",
    data: result,
  });
});

export const WebhookEventController = {
  listWebhookEvents,
  createWebhookEvent,
  markProcessed,
};
