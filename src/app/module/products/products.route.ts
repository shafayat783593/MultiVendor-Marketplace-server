import { prisma } from "../../lib/prisma.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { Router } from "express";
import { ProductController } from "./products.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { ProductValidation } from "./products.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get(
  "/",
  validateRequest(ProductValidation.productQueryZodSchema),
  ProductController.listProducts,
);
router.get("/mine", auth(Role.VENDOR), ProductController.listProducts);
router.get("/all", auth(Role.ADMIN, Role.SUPER_ADMIN), ProductController.listProducts);
router.patch(
  "/:id/moderate",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  catchAsync(async (req, res) => {
    const status = req.body.status === "ACTIVE" ? "ACTIVE" : "INACTIVE";
    await prisma.product.update({ where: { id: req.params.id as string }, data: { status } });
    res.json({ success: true });
  }),
);
router.get("/:id", ProductController.getProductById);
router.post(
  "/",
  auth(Role.VENDOR),
  validateRequest(ProductValidation.productZodSchema),
  ProductController.createProduct,
);
router.patch(
  "/:id",
  auth(Role.VENDOR),
  validateRequest(ProductValidation.productUpdateZodSchema),
  ProductController.updateProduct,
);
router.delete("/:id", auth(Role.VENDOR), ProductController.deleteProduct);

export const ProductRoutes = router;
