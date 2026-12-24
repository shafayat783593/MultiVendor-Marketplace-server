import { Router } from "express";
import { ProductController } from "./products.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { ProductValidation } from "./products.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get("/", validateRequest(ProductValidation.productQueryZodSchema), ProductController.listProducts);
router.get("/:id", ProductController.getProductById);
router.post("/", auth(Role.VENDOR), validateRequest(ProductValidation.productZodSchema), ProductController.createProduct);
router.patch("/:id", auth(Role.VENDOR), validateRequest(ProductValidation.productUpdateZodSchema), ProductController.updateProduct);
router.delete("/:id", auth(Role.VENDOR), ProductController.deleteProduct);

export const ProductRoutes = router;
