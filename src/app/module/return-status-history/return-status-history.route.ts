import { Role } from "@prisma/client";
import { Router } from "express";
import { ReturnStatusHistoryController } from "./return-status-history.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { ReturnStatusHistoryValidation } from "./return-status-history.validation.js";

const router = Router();

router.get(
  "/",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(ReturnStatusHistoryValidation.returnStatusHistoryQueryZodSchema),
  ReturnStatusHistoryController.listReturnStatusHistory,
);

export const ReturnStatusHistoryRoutes = router;
