import { owns } from "../../middleware/owns.js";
import { Router } from "express";
import { ReturnRequestController } from "./return-requests.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { ReturnRequestValidation } from "./return-requests.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get(
  "/",
  auth(),
  validateRequest(ReturnRequestValidation.returnRequestQueryZodSchema),
  ReturnRequestController.listReturnRequests,
);
router.post(
  "/",
  auth(Role.CUSTOMER),
  validateRequest(ReturnRequestValidation.returnRequestZodSchema),
  ReturnRequestController.createReturnRequest,
);
router.patch(
  "/:id/status",
  auth(Role.VENDOR, Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(ReturnRequestValidation.returnRequestStatusZodSchema),
  owns("return"),
  ReturnRequestController.updateReturnRequestStatus,
);

export const ReturnRequestRoutes = router;
