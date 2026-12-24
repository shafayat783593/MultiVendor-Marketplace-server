import bcrypt from "bcryptjs";
import { Role, UserStatus } from "@prisma/client";
import { jwtUtils } from "../../utils/jwt.js";
import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import config from "../../config/index.js";
import type { IRegisterPayload, ILoginPayload, ISellerApplyPayload, IRequestUser } from "./auth.interface.js";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: config.cookie_secure,
  sameSite: config.cookie_same_site as "lax" | "strict" | "none",
  domain: config.cookie_domain,
  path: "/",
};

const issueTokenPair = (user: { id: string; fullName: string; email: string; role: Role }) => {
  const jwtPayload = { userId: user.id, name: user.fullName, email: user.email, role: user.role };
  const accessToken = jwtUtils.signAccessToken(jwtPayload);
  const refreshToken = jwtUtils.signRefreshToken(jwtPayload);
  return { accessToken, refreshToken };
};

const setAuthCookies = (
  res: any,
  tokens: { accessToken: string; refreshToken: string },
) => {
  const maxAgeAccess = 1000 * 60 * 15; // 15 minutes
  const maxAgeRefresh = 1000 * 60 * 60 * 24 * 7; // 7 days

  res.cookie("accessToken", tokens.accessToken, {
    ...COOKIE_OPTIONS,
    maxAge: maxAgeAccess,
  });
  res.cookie("refreshToken", tokens.refreshToken, {
    ...COOKIE_OPTIONS,
    maxAge: maxAgeRefresh,
  });
};

const clearAuthCookies = (res: any) => {
  res.clearCookie("accessToken", { ...COOKIE_OPTIONS, path: "/" });
  res.clearCookie("refreshToken", { ...COOKIE_OPTIONS, path: "/" });
};

const register = async (payload: IRegisterPayload) => {
  const existingUser = await prisma.user.findUnique({ where: { email: payload.email } });
  if (existingUser) {
    throw new AppError(409, "User with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(payload.password, 12);

  const user = await prisma.user.create({
    data: {
      email: payload.email,
      passwordHash: hashedPassword,
      fullName: payload.fullName,
      phone: payload.phone || null,
      role: Role.CUSTOMER,
      status: UserStatus.ACTIVE,
    },
  });

  const tokens = issueTokenPair(user);
  return {
    ...tokens,
    user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
  };
};

const login = async (payload: ILoginPayload) => {
  const user = await prisma.user.findUnique({ where: { email: payload.email } });
  if (!user) {
    throw new AppError(401, "Invalid credentials");
  }

  const isPasswordMatched = await bcrypt.compare(payload.password, user.passwordHash);
  if (!isPasswordMatched) {
    throw new AppError(401, "Invalid credentials");
  }

  const tokens = issueTokenPair(user);
  return {
    ...tokens,
    user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
  };
};

const applySeller = async (user: IRequestUser, payload: ISellerApplyPayload) => {
  const existingProfile = await prisma.sellerProfile.findUnique({ where: { userId: user.userId } });
  if (existingProfile) {
    throw new AppError(409, "Seller profile already exists");
  }

  const seller = await prisma.sellerProfile.create({
    data: {
      userId: user.userId,
      businessName: payload.businessName,
      tradeLicenseNo: payload.tradeLicenseNo || null,
      phone: payload.phone,
      email: payload.email,
      address: payload.address,
      status: "PENDING",
    },
  });

  return seller;
};

const getMe = async (user: IRequestUser) => {
  const found = await prisma.user.findUnique({
    where: { id: user.userId },
    include: { sellerProfile: true },
    omit: { passwordHash: true },
  });
  if (!found) {
    throw new AppError(404, "User not found");
  }
  return found;
};

const logout = async () => {
  // Stateless JWT logout: client clears cookies. Server-side token revocation
  // can be added later via a Redis blocklist if needed.
  return { success: true };
};

export const AuthService = {
  register,
  login,
  applySeller,
  getMe,
  logout,
  setAuthCookies,
  clearAuthCookies,
};
