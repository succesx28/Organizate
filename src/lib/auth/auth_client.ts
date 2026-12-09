"use client";

import { createAuthClient } from "better-auth/react";

/** Browser client for sign-in, sign-out and password reset (same-origin). */
export const auth_client = createAuthClient();
