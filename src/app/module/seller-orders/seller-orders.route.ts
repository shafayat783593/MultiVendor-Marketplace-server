import { Router } from "express";
import { SellerOrderController } from "./seller-orders.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { SellerOrderValidation } from "./seller-orders.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get(
  "/",
  auth(Role.VENDOR, Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(SellerOrderValidation.sellerOrderQueryZodSchema),
  SellerOrderController.listSellerOrders,
);
router.get(
  "/:id",
  auth(Role.VENDOR, Role.ADMIN, Role.SUPER_ADMIN),
  SellerOrderController.getSellerOrderById,
);
router.patch(
  "/:id/status",
  auth(Role.VENDOR),
  validateRequest(SellerOrderValidation.sellerOrderStatusZodSchema),
  SellerOrderController.updateSellerOrderStatus,
);

export const SellerOrderRoutes = router;
