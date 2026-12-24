import { Router } from "express";
import { AuthController } from "./auth.controller.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { AuthValidation } from "./auth.validation.js";
import { Role } from "@prisma/client";

const router = Router();

router.post("/register", validateRequest(AuthValidation.registerZodSchema), AuthController.register);
router.post("/login", validateRequest(AuthValidation.loginZodSchema), AuthController.login);
router.post("/logout", auth(), AuthController.logout);
router.post(
  "/apply-seller",
  auth(Role.CUSTOMER),
  validateRequest(AuthValidation.sellerApplyZodSchema),
  AuthController.applySeller,
);
router.get("/me", auth(), AuthController.getMe);

export const AuthRoutes = router;
