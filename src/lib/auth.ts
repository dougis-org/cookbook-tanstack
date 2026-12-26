import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { username, jwt } from "better-auth/plugins";
import { oauthProvider } from "@better-auth/oauth-provider";
import { getMongoClient } from "@/db";
import { sendEmail } from "@/lib/mail";
import { publishPendingRecipes } from "@/server/recipes/pendingRecipes";
import React from "react";
import { z } from "zod";
import { DEFAULT_PRINT_PLACEMENTS, PRINT_PLACEMENTS, PRINT_PLACEMENT_KEYS } from "@/lib/printPreferences";
import { VerificationEmail } from "@/emails/VerificationEmail";
import { PasswordResetEmail } from "@/emails/PasswordResetEmail";

function requiredBetterAuthUrl(): string {
  const url = process.env.BETTER_AUTH_URL;
  if (!url) {
    throw new Error("BETTER_AUTH_URL is not set");
  }
  return url;
}

// Server-side allow-list: Better-Auth runs `validator.input` in the updateUser
// request path before the adapter write, so out-of-range or non-string values
// are rejected and nothing is persisted.
const placementSchema = z.enum(PRINT_PLACEMENTS);
const printPlacementFields = Object.fromEntries(
  PRINT_PLACEMENT_KEYS.map((key) => [
    key,
    {
      type: "string" as const,
      defaultValue: DEFAULT_PRINT_PLACEMENTS[key],
      required: false,
      validator: { input: placementSchema },
    },
  ]),
) as Record<
  (typeof PRINT_PLACEMENT_KEYS)[number],
  {
    type: "string";
    defaultValue: string;
    required: false;
    validator: { input: typeof placementSchema };
  }
>;

// Strict on write: the order must be a comma-separated permutation of all print
// keys. Reads stay lenient (resolvePrintOrder). No defaultValue so absent
// values resolve to the default order in code.
const printElementOrderSchema = z.string().refine((value) => {
  const parts = value.split(",");
  return (
    parts.length === PRINT_PLACEMENT_KEYS.length &&
    new Set(parts).size === parts.length &&
    parts.every((part) => (PRINT_PLACEMENT_KEYS as readonly string[]).includes(part))
  );
}, "Invalid print element order");

export const auth = betterAuth({
  trustedOrigins:
    process.env.BETTER_AUTH_TRUSTED_ORIGINS?.split(",")
      .map((s) => s.trim())
      .filter(Boolean) ?? [],
  // Workaround for nested MongoDB dependency versions (mongoose has its own mongodb package).
  // Cast through unknown to avoid incompatible driver type declarations while retaining runtime behavior.
  database: mongodbAdapter(
    getMongoClient().db() as unknown as import("mongodb").Db,
  ),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    sendResetPassword: async ({ user, url }) => {
      void sendEmail({
        to: user.email,
        subject: "Reset your password",
        text: `Reset your password: ${url}`,
        react: React.createElement(PasswordResetEmail, { url }),
      }).catch((error) => {
        console.error("Failed to send reset password email:", error);
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user, url }) => {
      void sendEmail({
        to: user.email,
        subject: "Verify your email address",
        text: `Verify your email address: ${url}`,
        react: React.createElement(VerificationEmail, { url, name: user.name ?? undefined }),
      }).catch((error) => {
        console.error("Failed to send verification email:", error);
      });
    },
    afterEmailVerification: async (user) => {
      await publishPendingRecipes(user.id);
    },
  },
  user: {
    additionalFields: {
      tier: {
        type: "string" as const,
        defaultValue: "home-cook",
        required: false,
        input: false,
      },
      isAdmin: {
        type: "boolean" as const,
        defaultValue: false,
        required: false,
        input: false,
      },
      theme: {
        type: "string" as const,
        defaultValue: "dark",
        required: false,
      },
      ...printPlacementFields,
      printElementOrder: {
        type: "string" as const,
        required: false,
        validator: { input: printElementOrderSchema },
      },
      // Legacy input: no longer exposed in PrintPreferences. Read only by
      // resolvePrintPreferences when a placement field is absent.
      printShowMeta: {
        type: "boolean" as const,
        defaultValue: true,
        required: false,
      },
      printShowIngredients: {
        type: "boolean" as const,
        defaultValue: true,
        required: false,
      },
      printShowInstructions: {
        type: "boolean" as const,
        defaultValue: true,
        required: false,
      },
      printShowNotes: {
        type: "boolean" as const,
        defaultValue: true,
        required: false,
      },
      printShowPersonalNotes: {
        type: "boolean" as const,
        defaultValue: true,
        required: false,
      },
      printShowImage: {
        type: "boolean" as const,
        defaultValue: false,
        required: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 24 hours
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5 minutes
    },
  },
  plugins: [
    username(),
    jwt(),
    oauthProvider({
      loginPage: "/auth/login",
      consentPage: "/oauth/consent",
      scopes: ["openid", "profile", "email", "offline_access", "read:own-content"],
      // Pins the only valid token audience to this app's own baseURL via a
      // single protected resource (1.7 replaced `validAudiences` with
      // `resources`). With one resource and no dynamic client registration
      // enabled, there is no "other" audience for a token to be misdirected
      // to (GHSA-p2fr-6hmx-4528, fixed in 1.7). `src/server/alexa/token-validation.ts`
      // independently re-checks `audience` on every verification as
      // defense-in-depth.
      resources: [requiredBetterAuthUrl()],
    }),
    tanstackStartCookies(), // must be last
  ],
});

export type Auth = typeof auth;
