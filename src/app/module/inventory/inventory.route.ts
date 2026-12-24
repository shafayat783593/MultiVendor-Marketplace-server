import { Router } from "express";
import { InventoryController } from "./inventory.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { InventoryValidation } from "./inventory.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get("/", auth(), validateRequest(InventoryValidation.inventoryQueryZodSchema), InventoryController.listInventory);
router.get("/product/:productId", auth(), InventoryController.getInventoryByProduct);
router.patch("/:id", auth(Role.VENDOR, Role.ADMIN, Role.SUPER_ADMIN), validateRequest(InventoryValidation.inventoryZodSchema), InventoryController.updateInventory);
router.patch("/:id/adjust-stock", auth(Role.VENDOR, Role.ADMIN, Role.SUPER_ADMIN), InventoryController.adjustStock);

export const InventoryRoutes = router;
