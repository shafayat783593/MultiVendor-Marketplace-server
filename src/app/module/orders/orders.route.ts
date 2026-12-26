import { Router } from "express";
import { OrderController } from "./orders.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { OrderValidation } from "./orders.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get(
  "/",
  auth(Role.CUSTOMER, Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(OrderValidation.orderQueryZodSchema),
  OrderController.listOrders,
);
router.get("/:id", auth(), OrderController.getOrderById);
router.post(
  "/",
  auth(Role.CUSTOMER),
  validateRequest(OrderValidation.orderZodSchema),
  OrderController.createOrder,
);
router.post("/:id/cancel", auth(Role.CUSTOMER), OrderController.cancelOrder);

export const OrderRoutes = router;
