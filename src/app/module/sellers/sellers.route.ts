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

router.post("/apply", auth(Role.CUSTOMER), validateRequest(SellerValidation.sellerProfileZodSchema), catchAsync(async (req, res) => {
  const userId = req.user!.userId;
  if (await prisma.sellerProfile.findUnique({ where: { userId } })) throw new AppError(409, "You have already applied");
  const data = await prisma.sellerProfile.create({ data: { ...req.body, userId, status: "PENDING" } });
  res.status(201).json({ success: true, data });
}));

// an approved applicant becomes a vendor
const promote = catchAsync(async (req, _res, next) => {
  if (req.body.status === "APPROVED") {
    await prisma.user.updateMany({ where: { sellerProfile: { id: req.params.id as string }, role: "CUSTOMER" }, data: { role: "VENDOR" } });
  }
  next();
});

router.get("/", auth(Role.ADMIN, Role.SUPER_ADMIN), validateRequest(SellerValidation.sellerQueryZodSchema), SellerController.listSellers);
router.get("/my-profile", auth(Role.VENDOR), SellerController.getMyProfile);
router.get("/:id", auth(Role.ADMIN, Role.SUPER_ADMIN), SellerController.getSellerById);
router.patch("/my-profile", auth(Role.VENDOR), validateRequest(SellerValidation.sellerProfileZodSchema), SellerController.updateMyProfile);
router.patch("/:id/status", auth(Role.ADMIN, Role.SUPER_ADMIN), validateRequest(SellerValidation.sellerStatusZodSchema), promote, SellerController.updateSellerStatus);

export const SellerRoutes = router;
