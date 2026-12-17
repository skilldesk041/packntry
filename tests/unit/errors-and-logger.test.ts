import { describe, expect, it } from "vitest";
import {
  AppError,
  ConfigurationError,
  NotFoundError,
  ValidationError,
  toSafeErrorResponse,
} from "@/server/errors";
import { redactSensitiveData } from "@/server/logger";

describe("Security Redaction & Safe Error Handling", () => {
  it("redacts sensitive keys recursively in log context", () => {
    const input = {
      userId: "u-1",
      password: "super-secret-password",
      nested: {
        databaseUrl: "postgresql://user:pass@host:5432/db",
        authorization: "Bearer abc",
        safeField: "ok",
      },
    };

    const redacted = redactSensitiveData(input) as Record<string, unknown>;
    expect(redacted.userId).toBe("u-1");
    expect(redacted.password).toBe("[REDACTED]");
    expect((redacted.nested as Record<string, unknown>).databaseUrl).toBe("[REDACTED]");
    expect((redacted.nested as Record<string, unknown>).authorization).toBe("[REDACTED]");
    expect((redacted.nested as Record<string, unknown>).safeField).toBe("ok");
  });

  it("hides internal details for 500 errors and preserves safe 4xx messages", () => {
    const configErr = new ConfigurationError("Missing internal secret");
    const safe500 = toSafeErrorResponse(configErr, { isProd: true });
    expect(safe500.statusCode).toBe(500);
    expect(safe500.body.error.code).toBe("CONFIGURATION_ERROR");
    expect(safe500.body.error.message).not.toContain("secret");

    const validationErr = new ValidationError("Invalid GST number format");
    const safe400 = toSafeErrorResponse(validationErr);
    expect(safe400.statusCode).toBe(400);
    expect(safe400.body.error.message).toBe("Invalid GST number format");

    const notFoundErr = new NotFoundError("Item not found");
    expect(toSafeErrorResponse(notFoundErr).statusCode).toBe(404);

    const unknown = toSafeErrorResponse(new Error("raw stack detail"));
    expect(unknown.statusCode).toBe(500);
    expect(unknown.body.error.code).toBe("INTERNAL_ERROR");
    expect(unknown.body.error.message).not.toContain("raw stack detail");

    expect(configErr).toBeInstanceOf(AppError);
  });
});
