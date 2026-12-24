import { Router } from "express";
import { SellerController } from "./sellers.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { SellerValidation } from "./sellers.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.get("/", auth(), validateRequest(SellerValidation.sellerQueryZodSchema), SellerController.listSellers);
router.get("/:id", auth(), SellerController.getSellerById);
router.get("/my-profile", auth(Role.VENDOR), SellerController.getMyProfile);
router.patch("/my-profile", auth(Role.VENDOR), validateRequest(SellerValidation.sellerProfileZodSchema), SellerController.updateMyProfile);
router.patch("/:id/status", auth(Role.ADMIN, Role.SUPER_ADMIN), validateRequest(SellerValidation.sellerStatusZodSchema), SellerController.updateSellerStatus);

export const SellerRoutes = router;
