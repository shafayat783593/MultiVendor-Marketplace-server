import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { ShipmentService } from "./shipments.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type {
  IShipmentPayload,
  IShipmentStatusUpdate,
  IShipmentQuery,
} from "./shipments.interface.js";

const listShipments = catchAsync(async (req: Request, res: Response) => {
  const result = await ShipmentService.listShipments(
    req.query as unknown as IShipmentQuery,
    req.user!.userId,
    req.user!.role,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Shipments retrieved",
    data: result,
  });
});

const createShipment = catchAsync(async (req: Request, res: Response) => {
  const result = await ShipmentService.createShipment(req.body as IShipmentPayload);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message: "Shipment created",
    data: result,
  });
});

const updateShipmentStatus = catchAsync(async (req: Request, res: Response) => {
  const result = await ShipmentService.updateShipmentStatus(
    req.params.id as string,
    req.body as IShipmentStatusUpdate,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Shipment status updated",
    data: result,
  });
});

export const ShipmentController = {
  listShipments,
  createShipment,
  updateShipmentStatus,
};
