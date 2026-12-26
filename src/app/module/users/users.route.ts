import bcrypt from "bcryptjs";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { auth } from "../../middleware/auth.js";
import { Role } from "@prisma/client";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";

const router = Router();
const select = { id: true, fullName: true, email: true, role: true, status: true };

const list = (role: "CUSTOMER" | "ADMIN") =>
  catchAsync(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const [data, total] = await prisma.$transaction([
      prisma.user.findMany({
        where: { role },
        select,
        skip: (page - 1) * 20,
        take: 20,
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.count({ where: { role } }),
    ]);
    res.json({ success: true, data: { data, meta: { totalPages: Math.ceil(total / 20) } } });
  });
router.get("/customers", auth(Role.ADMIN, Role.SUPER_ADMIN), list("CUSTOMER"));
router.get("/admins", auth(Role.SUPER_ADMIN), list("ADMIN"));

router.patch(
  "/customers/:id/status",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  catchAsync(async (req, res) => {
    const status = req.body.status === "ACTIVE" ? "ACTIVE" : "SUSPENDED";
    const changed = await prisma.user.updateMany({
      where: { id: req.params.id as string, role: "CUSTOMER" },
      data: { status },
    });
    if (!changed.count) throw new AppError(404, "Customer not found");
    res.json({ success: true });
  }),
);

router.post(
  "/admins",
  auth(Role.SUPER_ADMIN),
  catchAsync(async (req, res) => {
    const { fullName, email, password } = req.body as Record<string, string>;
    if (!fullName || !email || !password || password.length < 8)
      throw new AppError(400, "Name, email and an 8+ character password are required");
    const data = await prisma.user.create({
      data: {
        fullName,
        email: email.toLowerCase(),
        passwordHash: await bcrypt.hash(password, 12),
        role: "ADMIN",
      },
      select,
    });
    res.status(201).json({ success: true, data });
  }),
);
router.patch(
  "/admins/:id",
  auth(Role.SUPER_ADMIN),
  catchAsync(async (req, res) => {
    const changed = await prisma.user.updateMany({
      where: { id: req.params.id as string, role: "ADMIN" },
      data: req.body.status === "CUSTOMER" ? { role: "CUSTOMER" } : {},
    });
    if (!changed.count) throw new AppError(404, "Admin not found");
    res.json({ success: true });
  }),
);

export const UserRoutes = router;
