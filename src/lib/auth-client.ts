"use client";

import { createAuthClient } from "better-auth/react";
import { twoFactorClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [
    twoFactorClient({
      onTwoFactorRedirect() {
        // Full document navigation required outside React hook context when MFA challenge triggers.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/auth/mfa");
      },
    }),
  ],
});
