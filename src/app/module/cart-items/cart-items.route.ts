import { Router } from "express";
import { auth } from "../../middleware/auth.js";

const router = Router();

router.get("/", auth(), (_req, res) => {
  res.json({ message: "Cart items" });
});

export const CartItemRoutes = router;
