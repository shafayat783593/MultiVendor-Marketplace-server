import { Role } from "@prisma/client";
import { Router } from "express";
import { OrderItemController } from "./order-items.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { OrderItemValidation } from "./order-items.validation.js";

const router = Router();

router.get(
  "/",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(OrderItemValidation.orderItemQueryZodSchema),
  OrderItemController.listOrderItems,
);
router.get("/:id", auth(Role.ADMIN, Role.SUPER_ADMIN), OrderItemController.getOrderItemById);

export const OrderItemRoutes = router;
