export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(statusCode: number, message: string, code: string = "ERROR", details?: unknown) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message: string, details?: unknown): AppError {
    return new AppError(400, message, "BAD_REQUEST", details);
  }

  static unauthorized(message: string = "Unauthorized"): AppError {
    return new AppError(401, message, "UNAUTHORIZED");
  }

  static forbidden(message: string = "Forbidden"): AppError {
    return new AppError(403, message, "FORBIDDEN");
  }

  static notFound(message: string = "Resource not found"): AppError {
    return new AppError(404, message, "NOT_FOUND");
  }

  static conflict(message: string): AppError {
    return new AppError(409, message, "CONFLICT");
  }

  static tooManyRequests(message: string = "Too many requests"): AppError {
    return new AppError(429, message, "RATE_LIMIT_EXCEEDED");
  }

  static internal(message: string = "Internal server error"): AppError {
    return new AppError(500, message, "INTERNAL_ERROR");
  }
}
