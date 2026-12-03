// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const { verifyBearerToken } = vi.hoisted(() => ({ verifyBearerToken: vi.fn() }));
vi.mock("better-auth/oauth2", () => ({ verifyBearerToken }));

import { validateAlexaAccessToken, ALEXA_READ_SCOPE } from "../token-validation";

describe("validateAlexaAccessToken", () => {
  beforeEach(() => {
    verifyBearerToken.mockReset();
    process.env.BETTER_AUTH_URL = "https://cookbook.test";
  });

  it("returns null when no token is presented", async () => {
    const result = await validateAlexaAccessToken(undefined);
    expect(result).toBeNull();
    expect(verifyBearerToken).not.toHaveBeenCalled();
  });

  it("returns the linked user id for a valid, unexpired token with the required scope", async () => {
    verifyBearerToken.mockResolvedValue({ sub: "user-123" });

    const result = await validateAlexaAccessToken("valid-token");

    expect(result).toEqual({ userId: "user-123" });
    expect(verifyBearerToken).toHaveBeenCalledWith(
      "valid-token",
      expect.objectContaining({
        requiredScopes: [ALEXA_READ_SCOPE],
        jwksUrl: "https://cookbook.test/api/auth/jwks",
        verifyOptions: { audience: "https://cookbook.test", issuer: "https://cookbook.test" },
      }),
    );
  });

  it("returns null for an expired access token", async () => {
    verifyBearerToken.mockRejectedValue(new Error("token expired"));

    const result = await validateAlexaAccessToken("expired-token");

    expect(result).toBeNull();
  });

  it("returns null for a revoked access token", async () => {
    verifyBearerToken.mockRejectedValue(new Error("token revoked"));

    const result = await validateAlexaAccessToken("revoked-token");

    expect(result).toBeNull();
  });
});
