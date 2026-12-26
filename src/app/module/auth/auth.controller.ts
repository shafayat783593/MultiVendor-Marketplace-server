import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { AuthService } from "./auth.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type { IRegisterPayload, ILoginPayload } from "./auth.interface.js";

const register = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthService.register(req.body as IRegisterPayload);
  AuthService.setAuthCookies(res, result);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message: "User registered successfully",
    data: { user: result.user },
  });
});

const login = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthService.login(req.body as ILoginPayload);
  AuthService.setAuthCookies(res, result);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Login successful",
    data: { user: result.user },
  });
});

const getMe = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await AuthService.getMe(user);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Profile retrieved",
    data: result,
  });
});

const logout = catchAsync(async (req: Request, res: Response) => {
  await AuthService.logout(req.cookies?.accessToken, req.cookies?.refreshToken);
  AuthService.clearAuthCookies(res);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Logged out successfully",
    data: null,
  });
});

const refresh = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthService.refresh(req.cookies?.refreshToken).catch((error) => {
    AuthService.clearAuthCookies(res);
    throw error;
  });
  AuthService.setAuthCookies(res, result);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Session refreshed",
    data: { user: result.user },
  });
});

export const AuthController = {
  register,
  login,
  refresh,
  getMe,
  logout,
};
