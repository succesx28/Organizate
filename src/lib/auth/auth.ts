import "server-only";
import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/db/prisma";
import { build_action_email, send_email } from "@/lib/email/email_service";
import { server_env } from "@/lib/env";

const is_deployed = server_env.APP_ENV !== "development";
const uses_https = server_env.APP_URL.startsWith("https://");

const timestamps = { createdAt: "created_at", updatedAt: "updated_at" } as const;

/**
 * Better Auth configuration (ADR-003).
 * - Database sessions (revocable), 8 h lifetime refreshed every hour of use.
 * - Passwords hashed by Better Auth (scrypt); never stored in plaintext.
 * - Rate limiting stored in the database, stricter on sign-in and reset.
 * - Field names mapped to the snake_case schema.
 */
export const auth = betterAuth({
  appName: "Organízate",
  baseURL: server_env.BETTER_AUTH_URL,
  secret: server_env.BETTER_AUTH_SECRET,
  trustedOrigins: [server_env.APP_URL],
  database: prismaAdapter(prisma, { provider: "mysql" }),
  advanced: {
    database: { generateId: () => randomUUID() },
    useSecureCookies: uses_https,
  },
  user: { fields: { emailVerified: "email_verified", ...timestamps } },
  session: {
    expiresIn: 60 * 60 * 8,
    updateAge: 60 * 60,
    fields: { userId: "user_id", expiresAt: "expires_at", ipAddress: "ip_address", userAgent: "user_agent", ...timestamps },
    additionalFields: {
      // Never writable by the client (input: false); always re-validated against memberships.
      active_law_firm_id: { type: "string", required: false, input: false },
    },
  },
  account: {
    fields: {
      accountId: "account_id",
      providerId: "provider_id",
      userId: "user_id",
      accessToken: "access_token",
      refreshToken: "refresh_token",
      idToken: "id_token",
      accessTokenExpiresAt: "access_token_expires_at",
      refreshTokenExpiresAt: "refresh_token_expires_at",
      ...timestamps,
    },
  },
  verification: { fields: { expiresAt: "expires_at", ...timestamps } },
  rateLimit: {
    enabled: true,
    storage: "database",
    modelName: "rate_limit",
    fields: { lastRequest: "last_request" },
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: server_env.AUTH_SIGN_IN_MAX_PER_MINUTE },
      "/sign-up/email": { window: 300, max: 5 },
      "/request-password-reset": { window: 300, max: 3 },
      "/reset-password": { window: 300, max: 5 },
    },
  },
  emailAndPassword: {
    enabled: true,
    disableSignUp: server_env.ALLOW_SIGN_UP === "false",
    minPasswordLength: 10,
    maxPasswordLength: 128,
    requireEmailVerification: is_deployed,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    // Completing a reset proves control of the mailbox (also used to accept invitations).
    async onPasswordReset({ user }) {
      await prisma.user.update({ where: { id: user.id }, data: { email_verified: true } });
    },
    async sendResetPassword({ user, url }) {
      const content = build_action_email({
        title: "Restablecer contraseña",
        intro: "Recibimos una solicitud para definir o restablecer la contraseña de tu cuenta en Organízate.",
        action_label: "Definir contraseña",
        url,
        footer: "El enlace vence en 1 hora. Si no lo solicitaste, ignora este mensaje.",
      });
      await send_email({ to: { email: user.email, name: user.name }, subject: "Organízate: definir contraseña", ...content });
    },
  },
  emailVerification: {
    sendOnSignUp: is_deployed,
    autoSignInAfterVerification: true,
    async sendVerificationEmail({ user, url }) {
      const content = build_action_email({
        title: "Verifica tu correo",
        intro: "Confirma tu dirección de correo para activar tu cuenta en Organízate.",
        action_label: "Verificar correo",
        url,
        footer: "Si no creaste esta cuenta, ignora este mensaje.",
      });
      await send_email({ to: { email: user.email, name: user.name }, subject: "Organízate: verifica tu correo", ...content });
    },
  },
  // Must be the last plugin: lets Server Actions set auth cookies.
  plugins: [nextCookies()],
});

export type Auth_Session = typeof auth.$Infer.Session;
