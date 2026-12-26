import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { Router } from "express";
import { SellerController } from "./sellers.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { SellerValidation } from "./sellers.validation.js";
import { Role } from "@prisma/client";

const router = Router();

// a rejected applicant may correct the form and apply again
router.post(
  "/apply",
  auth(Role.CUSTOMER),
  validateRequest(SellerValidation.sellerApplicationZodSchema),
  catchAsync(async (req, res) => {
    const userId = req.user!.userId;
    const existing = await prisma.sellerProfile.findUnique({ where: { userId } });
    if (existing && existing.status !== "REJECTED")
      throw new AppError(409, "You have already applied");
    const values = {
      ...req.body,
      status: "PENDING" as const,
      rejectionReason: null,
      reviewedAt: null,
      reviewedById: null,
    };
    const data = await prisma.sellerProfile.upsert({
      where: { userId },
      create: { ...values, userId },
      update: values,
    });
    res.status(201).json({ success: true, data });
  }),
);

router.get(
  "/application",
  auth(),
  catchAsync(async (req, res) => {
    const data = await prisma.sellerProfile.findUnique({ where: { userId: req.user!.userId } });
    res.json({ success: true, data });
  }),
);

router.get(
  "/",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(SellerValidation.sellerQueryZodSchema),
  SellerController.listSellers,
);
router.get("/my-profile", auth(Role.VENDOR), SellerController.getMyProfile);
router.get("/:id", auth(Role.ADMIN, Role.SUPER_ADMIN), SellerController.getSellerById);
router.patch(
  "/my-profile",
  auth(Role.VENDOR),
  validateRequest(SellerValidation.sellerProfileZodSchema),
  SellerController.updateMyProfile,
);
router.patch(
  "/:id/status",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(SellerValidation.sellerStatusZodSchema),
  SellerController.updateSellerStatus,
);

export const SellerRoutes = router;
