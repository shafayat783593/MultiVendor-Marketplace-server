import { Router } from "express";
import { WebhookEventController } from "./webhook-events.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { WebhookEventValidation } from "./webhook-events.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get(
  "/",
  auth(),
  validateRequest(WebhookEventValidation.webhookEventQueryZodSchema),
  WebhookEventController.listWebhookEvents,
);
router.post(
  "/",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(WebhookEventValidation.webhookEventZodSchema),
  WebhookEventController.createWebhookEvent,
);
router.patch(
  "/:id/processed",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  WebhookEventController.markProcessed,
);

export const WebhookEventRoutes = router;
