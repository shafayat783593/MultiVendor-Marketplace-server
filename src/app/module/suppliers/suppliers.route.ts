import { Router } from "express";
import { SupplierController } from "./suppliers.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { SupplierValidation } from "./suppliers.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get(
  "/",
  auth(),
  validateRequest(SupplierValidation.supplierQueryZodSchema),
  SupplierController.listSuppliers,
);
router.get("/:id", auth(), SupplierController.getSupplierById);
router.post(
  "/",
  auth(Role.VENDOR),
  validateRequest(SupplierValidation.supplierZodSchema),
  SupplierController.createSupplier,
);
router.patch(
  "/:id",
  auth(Role.VENDOR),
  validateRequest(SupplierValidation.supplierZodSchema),
  SupplierController.updateSupplier,
);
router.patch(
  "/:id/status",
  auth(Role.VENDOR),
  validateRequest(SupplierValidation.supplierStatusZodSchema),
  SupplierController.updateSupplierStatus,
);

export const SupplierRoutes = router;
