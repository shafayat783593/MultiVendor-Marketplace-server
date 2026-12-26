import { Router } from "express";
import { CategoryController } from "./categories.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { CategoryValidation } from "./categories.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get(
  "/",
  validateRequest(CategoryValidation.categoryQueryZodSchema),
  CategoryController.listCategories,
);
router.get("/:id", CategoryController.getCategoryById);
router.post(
  "/",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(CategoryValidation.categoryZodSchema),
  CategoryController.createCategory,
);
router.patch(
  "/:id",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(CategoryValidation.categoryZodSchema),
  CategoryController.updateCategory,
);
router.delete("/:id", auth(Role.ADMIN, Role.SUPER_ADMIN), CategoryController.deleteCategory);

export const CategoryRoutes = router;
