import bcrypt from "bcryptjs";
import { Role, UserStatus } from "@prisma/client";
import { jwtUtils } from "../../utils/jwt.js";
import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import config from "../../config/index.js";
import { revokeToken, isRevoked } from "../../utils/tokenBlocklist.js";
import type { IRegisterPayload, ILoginPayload, IRequestUser } from "./auth.interface.js";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: config.cookie_secure,
  sameSite: config.cookie_same_site as "lax" | "strict" | "none",
  // browsers reject Domain=localhost in production; only set a real domain
  ...(config.cookie_domain && config.cookie_domain !== "localhost"
    ? { domain: config.cookie_domain }
    : {}),
  path: "/",
};

const issueTokenPair = (user: { id: string; fullName: string; email: string; role: Role }) => {
  const jwtPayload = { userId: user.id, name: user.fullName, email: user.email, role: user.role };
  const accessToken = jwtUtils.signAccessToken(jwtPayload);
  const refreshToken = jwtUtils.signRefreshToken(jwtPayload);
  return { accessToken, refreshToken };
};

const setAuthCookies = (res: any, tokens: { accessToken: string; refreshToken: string }) => {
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
  const user = await prisma.user.findUnique({
    where: { email: payload.email },
    omit: { passwordHash: false },
  });
  if (!user) {
    throw new AppError(401, "Invalid credentials");
  }

  const isPasswordMatched = await bcrypt.compare(payload.password, user.passwordHash);
  if (!isPasswordMatched) {
    throw new AppError(401, "Invalid credentials");
  }

  if (user.status === "SUSPENDED") throw new AppError(403, "Your account has been suspended");

  const tokens = issueTokenPair(user);
  return {
    ...tokens,
    user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
  };
};

const getMe = async (user: IRequestUser) => {
  const found = await prisma.user.findUnique({
    where: { id: user.userId },
    include: { sellerProfile: true },
  });
  if (!found) {
    throw new AppError(404, "User not found");
  }
  return found;
};

const logout = async (accessToken?: string, refreshToken?: string) => {
  await Promise.all([revokeToken(accessToken), revokeToken(refreshToken)]);
};

const refresh = async (token?: string) => {
  const verified = token ? jwtUtils.verifyToken(token, config.jwt_refresh_secret) : null;
  if (!token || !verified?.success || (await isRevoked(token))) {
    throw new AppError(401, "Session expired. Please log in again.");
  }
  const { userId } = verified.data as { userId: string };
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.status === "SUSPENDED")
    throw new AppError(401, "Session expired. Please log in again.");
  return {
    ...issueTokenPair(user),
    user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
  };
};

export const AuthService = {
  register,
  login,
  refresh,
  getMe,
  logout,
  setAuthCookies,
  clearAuthCookies,
};
