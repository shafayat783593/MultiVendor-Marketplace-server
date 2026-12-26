import type { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../utils/catchAsync.js";
import { AppError } from "../utils/AppError.js";
import config from "../config/index.js";
import { prisma } from "../lib/prisma.js";
import { jwtUtils } from "../utils/jwt.js";
import { Role } from "@prisma/client";
import { isRevoked } from "../utils/tokenBlocklist.js";
import type { JwtPayload } from "jsonwebtoken";

export interface RequestUser {
  email: string;
  name: string;
  userId: string;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      user?: RequestUser & { sellerId?: string | undefined };
    }
  }
}

export const auth = (...requiredRoles: Role[]) => {
  return catchAsync(async (req: Request, _res: Response, next: NextFunction) => {
    const token =
      req.cookies?.accessToken ||
      (req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.split(" ")[1]
        : req.headers.authorization);

    if (!token) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        "You are not logged in. Please log in to access this resource.",
      );
    }

    const verifiedToken = jwtUtils.verifyToken(token, config.jwt_access_secret);

    if (!verifiedToken.success) {
      if (verifiedToken.name === "TokenExpiredError") {
        throw new AppError(
          httpStatus.UNAUTHORIZED,
          "Your session has expired. Please login again.",
        );
      }
      throw new AppError(httpStatus.UNAUTHORIZED, "Invalid token. Please login again.");
    }

    const { userId } = verifiedToken.data as JwtPayload;

    if (await isRevoked(token)) {
      throw new AppError(httpStatus.UNAUTHORIZED, "You have been logged out. Please login again.");
    }

    const user = await prisma.user.findUnique({ where: { id: userId as string } });

    if (!user) {
      throw new AppError(httpStatus.UNAUTHORIZED, "User not found. Please log in again.");
    }

    if (user.status === "SUSPENDED") {
      throw new AppError(
        httpStatus.FORBIDDEN,
        "Your account has been suspended. Please contact support.",
      );
    }

    // role comes from the database, so approval/demotion applies without a re-login
    const { email, fullName: name, role } = user;
    if (requiredRoles.length && !requiredRoles.includes(role)) {
      throw new AppError(
        httpStatus.FORBIDDEN,
        "Forbidden. You don't have permission to access this resource.",
      );
    }

    let sellerId: string | undefined;
    if (role === "VENDOR") {
      const seller = await prisma.sellerProfile.findUnique({ where: { userId: userId as string } });
      // BR-02: only approved sellers may change data
      if (req.method !== "GET" && seller?.status !== "APPROVED") {
        throw new AppError(httpStatus.FORBIDDEN, "Your seller account is not approved.");
      }
      sellerId = seller?.id ?? "none";
    }

    req.user = {
      sellerId,
      email,
      name,
      userId,
      role,
    };

    next();
  });
};
