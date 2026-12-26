import { ShipmentStatus } from "@prisma/client";
import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import type {
  IShipmentPayload,
  IShipmentStatusUpdate,
  IShipmentQuery,
} from "./shipments.interface.js";

const listShipments = async (query: IShipmentQuery, userId: string, role: string) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.status) where.status = query.status;
  if (role === "VENDOR") where.sellerOrder = { seller: { userId } };
  else if (role === "CUSTOMER") where.sellerOrder = { order: { customerId: userId } };

  const [shipments, total] = await prisma.$transaction([
    prisma.shipment.findMany({
      where,
      skip,
      take: limit,
      include: { sellerOrder: { include: { seller: true, order: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.shipment.count({ where }),
  ]);

  return {
    data: shipments,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const createShipment = async (payload: IShipmentPayload) => {
  const sellerOrder = await prisma.sellerOrder.findUnique({ where: { id: payload.sellerOrderId } });
  if (!sellerOrder) throw new AppError(404, "Seller order not found");

  const existing = await prisma.shipment.findUnique({
    where: { sellerOrderId: payload.sellerOrderId },
  });
  if (existing) throw new AppError(409, "Shipment already exists for this seller order");

  return prisma.shipment.create({
    data: {
      sellerOrderId: payload.sellerOrderId,
      carrierName: payload.carrierName || null,
      trackingReference: payload.trackingReference || null,
      status: ShipmentStatus.PENDING,
    },
    include: { sellerOrder: true },
  });
};

const updateShipmentStatus = async (id: string, payload: IShipmentStatusUpdate) => {
  const shipment = await prisma.shipment.findUnique({ where: { id } });
  if (!shipment) throw new AppError(404, "Shipment not found");

  const updateData: any = { status: payload.status as ShipmentStatus };
  if (payload.status === "SHIPPED") updateData.shippedAt = new Date();
  if (payload.status === "DELIVERED") updateData.deliveredAt = new Date();

  return prisma.shipment.update({
    where: { id },
    data: updateData,
    include: { sellerOrder: true },
  });
};

export const ShipmentService = {
  listShipments,
  createShipment,
  updateShipmentStatus,
};
