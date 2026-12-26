import { Router } from "express";
import { StockMovementController } from "./stock-movements.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { StockMovementValidation } from "./stock-movements.validation.js";

const router = Router();

router.get(
  "/",
  auth(),
  validateRequest(StockMovementValidation.stockMovementQueryZodSchema),
  StockMovementController.listStockMovements,
);
router.post(
  "/",
  auth(),
  validateRequest(StockMovementValidation.stockMovementZodSchema),
  StockMovementController.createStockMovement,
);
router.get("/product/:productId", auth(), StockMovementController.getMovementsByProduct);

export const StockMovementRoutes = router;
