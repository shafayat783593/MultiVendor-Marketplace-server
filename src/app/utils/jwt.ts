import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import config from "../config/index.js";

const createToken = (
  payload: JwtPayload,
  secret: string,
  expiresIn: string,
) => {
  return jwt.sign(payload, secret, { expiresIn } as SignOptions);
};

const verifyToken = (token: string, secret: string) => {
  try {
    const verified = jwt.verify(token, secret);
    return { success: true, data: verified };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      name: error.name as "TokenExpiredError" | "JsonWebTokenError" | string,
    };
  }
};

export const jwtUtils = {
  createToken,
  verifyToken,
  signAccessToken: (payload: JwtPayload) =>
    createToken(payload, config.jwt_access_secret, config.jwt_access_expiry),
  signRefreshToken: (payload: JwtPayload) =>
    createToken(payload, config.jwt_refresh_secret, config.jwt_refresh_expiry),
};
