import { Router } from "express";
import { CartController } from "./cart.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { CartValidation } from "./cart.validation.js";

const router = Router();

router.get("/", auth(), CartController.getCart);
router.post(
  "/items",
  auth(),
  validateRequest(CartValidation.cartItemZodSchema),
  CartController.addItemToCart,
);
router.patch(
  "/items/:productId",
  auth(),
  validateRequest(CartValidation.cartQuantityZodSchema),
  CartController.updateCartItem,
);
router.delete("/items/:productId", auth(), CartController.removeCartItem);
router.delete("/", auth(), CartController.clearCart);

export const CartRoutes = router;
