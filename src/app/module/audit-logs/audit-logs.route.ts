import { Router } from "express";
import { AuditLogController } from "./audit-logs.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { AuditLogValidation } from "./audit-logs.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get(
  "/",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(AuditLogValidation.auditLogQueryZodSchema),
  AuditLogController.listAuditLogs,
);
router.post("/", auth(Role.ADMIN, Role.SUPER_ADMIN), AuditLogController.createAuditLog);

export const AuditLogRoutes = router;
