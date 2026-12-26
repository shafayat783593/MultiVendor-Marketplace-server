import type { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { catchAsync } from "../utils/catchAsync.js";

/** BR-03: the record must belong to the logged-in seller. Admins may moderate any return. */
export const owns = (kind: "shipment" | "newShipment" | "return") =>
  catchAsync(async (req: Request, _res: Response, next: NextFunction) => {
    const role = req.user?.role;
    if (kind === "return" && (role === "ADMIN" || role === "SUPER_ADMIN")) return next();
    const id = req.params.id as string;
    const owner =
      kind === "newShipment"
        ? (await prisma.sellerOrder.findUnique({ where: { id: req.body.sellerOrderId } }))?.sellerId
        : kind === "shipment"
          ? (await prisma.shipment.findUnique({ where: { id }, include: { sellerOrder: true } }))
              ?.sellerOrder.sellerId
          : (
              await prisma.returnRequest.findUnique({
                where: { id },
                include: { sellerOrder: true },
              })
            )?.sellerOrder.sellerId;
    if (!owner || owner !== req.user?.sellerId) throw new AppError(403, "Not authorized");
    next();
  });
