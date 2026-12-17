import "server-only";
import { isProduction } from "@/config/env";
import { logger } from "@/server/logger";

export type ErrorCode =
  | "CONFIGURATION_ERROR"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "UNAVAILABLE"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly exposeMessage: boolean;

  constructor(
    message: string,
    options: {
      code: ErrorCode;
      statusCode: number;
      exposeMessage?: boolean;
      cause?: unknown;
    }
  ) {
    super(message, { cause: options.cause });
    this.name = "AppError";
    this.code = options.code;
    this.statusCode = options.statusCode;
    this.exposeMessage = options.exposeMessage ?? options.statusCode < 500;
  }
}

export class ConfigurationError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(message, {
      code: "CONFIGURATION_ERROR",
      statusCode: 500,
      exposeMessage: false,
      cause,
    });
    this.name = "ConfigurationError";
  }
}

export class ValidationError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(message, {
      code: "VALIDATION_ERROR",
      statusCode: 400,
      exposeMessage: true,
      cause,
    });
    this.name = "ValidationError";
  }
}

export class ConflictError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(message, {
      code: "CONFLICT",
      statusCode: 409,
      exposeMessage: true,
      cause,
    });
    this.name = "ConflictError";
  }
}

export class AuthenticationError extends AppError {
  constructor(message = "Authentication is required") {
    super(message, {
      code: "UNAUTHORIZED",
      statusCode: 401,
      exposeMessage: true,
    });
    this.name = "AuthenticationError";
  }
}

export class AuthorizationError extends AppError {
  constructor(message = "You do not have permission to perform this action") {
    super(message, {
      code: "FORBIDDEN",
      statusCode: 403,
      exposeMessage: true,
    });
    this.name = "AuthorizationError";
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(message, {
      code: "NOT_FOUND",
      statusCode: 404,
      exposeMessage: true,
    });
    this.name = "NotFoundError";
  }
}

export class UnavailableError extends AppError {
  constructor(message = "Service or portal is not yet available") {
    super(message, {
      code: "UNAVAILABLE",
      statusCode: 503,
      exposeMessage: true,
    });
    this.name = "UnavailableError";
  }
}

export interface SafeErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
  };
}

export function toSafeErrorResponse(
  error: unknown,
  options?: { isProd?: boolean }
): {
  statusCode: number;
  body: SafeErrorResponse;
} {
  if (error instanceof AppError) {
    const prod = options?.isProd ?? safeIsProduction();
    const message =
      !prod || error.exposeMessage ? error.message : "An unexpected server error occurred.";
    if (error.statusCode >= 500) {
      logger.error("Application server error", {
        code: error.code,
        statusCode: error.statusCode,
        errorName: error.name,
      });
    }
    return {
      statusCode: error.statusCode,
      body: {
        error: {
          code: error.code,
          message,
        },
      },
    };
  }

  logger.error("Unhandled unexpected error", {
    errorType: error instanceof Error ? error.name : typeof error,
  });

  return {
    statusCode: 500,
    body: {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected server error occurred.",
      },
    },
  };
}

function safeIsProduction(): boolean {
  try {
    return isProduction();
  } catch {
    return process.env.NODE_ENV === "production";
  }
}
