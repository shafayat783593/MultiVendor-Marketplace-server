import { Router } from "express";
import { SellerOrderController } from "./seller-orders.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { SellerOrderValidation } from "./seller-orders.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get("/", auth(), validateRequest(SellerOrderValidation.sellerOrderQueryZodSchema), SellerOrderController.listSellerOrders);
router.get("/:id", auth(), SellerOrderController.getSellerOrderById);
router.patch("/:id/status", auth(Role.VENDOR), validateRequest(SellerOrderValidation.sellerOrderStatusZodSchema), SellerOrderController.updateSellerOrderStatus);

export const SellerOrderRoutes = router;
