import { Router } from "express";
import { AnalyticsController } from "./analytics.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { AnalyticsValidation } from "./analytics.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get(
  "/seller",
  auth(Role.VENDOR),
  validateRequest(AnalyticsValidation.analyticsQueryZodSchema),
  AnalyticsController.getSellerAnalytics,
);
router.get(
  "/admin",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(AnalyticsValidation.analyticsQueryZodSchema),
  AnalyticsController.getAdminAnalytics,
);

export const AnalyticsRoutes = router;
