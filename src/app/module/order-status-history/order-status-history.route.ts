import { Role } from "@prisma/client";
import { Router } from "express";
import { OrderStatusHistoryController } from "./order-status-history.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { OrderStatusHistoryValidation } from "./order-status-history.validation.js";

const router = Router();

router.get(
  "/",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(OrderStatusHistoryValidation.orderStatusHistoryQueryZodSchema),
  OrderStatusHistoryController.listOrderStatusHistory,
);

export const OrderStatusHistoryRoutes = router;
