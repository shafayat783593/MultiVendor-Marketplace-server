import { Router } from "express";
import { PaymentController } from "./payments.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { PaymentValidation } from "./payments.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get(
  "/",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(PaymentValidation.paymentQueryZodSchema),
  PaymentController.listPayments,
);
router.post(
  "/",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(PaymentValidation.paymentZodSchema),
  PaymentController.createPayment,
);
router.patch(
  "/:id/status",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  PaymentController.updatePaymentStatus,
);
router.get(
  "/order/:orderId",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  PaymentController.getPaymentByOrder,
);
router.post(
  "/expire-pending",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  PaymentController.expirePendingOnlinePayments,
);

export const PaymentRoutes = router;
