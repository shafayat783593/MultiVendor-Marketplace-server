import { owns } from "../../middleware/owns.js";
import { Router } from "express";
import { ShipmentController } from "./shipments.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { ShipmentValidation } from "./shipments.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get(
  "/",
  auth(),
  validateRequest(ShipmentValidation.shipmentQueryZodSchema),
  ShipmentController.listShipments,
);
router.post(
  "/",
  auth(Role.VENDOR),
  validateRequest(ShipmentValidation.shipmentZodSchema),
  owns("newShipment"),
  ShipmentController.createShipment,
);
router.patch(
  "/:id/status",
  auth(Role.VENDOR),
  validateRequest(ShipmentValidation.shipmentStatusZodSchema),
  owns("shipment"),
  ShipmentController.updateShipmentStatus,
);

export const ShipmentRoutes = router;
