"use client";

import { signOut as firebaseSignOut } from "firebase/auth";
import { LogOut, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { authClient } from "@/lib/auth-client";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";

const REASON_COPY: Record<string, { title: string; message: string }> = {
  not_super_admin: {
    title: "Super Admin Login Required",
    message:
      "You are currently signed in with a non-admin account (such as a Customer or Factory account). Sign out first and log in at Super Admin Login (/su/login) using your Admin ID, Password, Secret PIN, and Authenticator.",
  },
  mfa_required: {
    title: "Two-Factor Verification Required",
    message:
      "Your Super Admin session requires Two-Factor Authenticator (TOTP) verification before accessing /su.",
  },
  no_factory_membership: {
    title: "No Factory Organization Access",
    message:
      "Your current account is signed in, but it is not assigned to any Factory Organization or factory role (Owner, Manager, or Employee).",
  },
  missing_permission: {
    title: "Missing Factory Permission",
    message:
      "Your factory role does not include the required permission to view or manage this section.",
  },
};

export function AccessDeniedClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const portal = searchParams.get("portal") ?? "";
  const reason = searchParams.get("reason") ?? "";
  const perm = searchParams.get("perm") ?? "";
  const [signingOut, setSigningOut] = useState(false);

  const info = REASON_COPY[reason] ?? {
    title: "Access Denied",
    message: "Your account is authenticated, but you do not have permission to access this portal.",
  };

  const targetLogin =
    portal === "su" ? "/su/login" : portal === "factory" ? "/factory/login" : "/customer/login";
  const targetLoginLabel =
    portal === "su"
      ? "Sign Out & Go to Super Admin Login"
      : portal === "factory"
        ? "Sign Out & Switch Factory Account"
        : "Sign Out & Switch Account";

  async function handleSwitchAccount() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/firebase-session", { method: "DELETE" }).catch(() => undefined);
      await authClient.signOut().catch(() => undefined);
      if (isFirebaseConfigured()) {
        const fbAuth = getFirebaseAuth();
        if (fbAuth) {
          await firebaseSignOut(fbAuth).catch(() => undefined);
        }
      }
    } finally {
      router.push(targetLogin);
      router.refresh();
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <section className="w-full max-w-md rounded-xl border border-border bg-surface p-8 text-center shadow-sm">
        <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-danger/10 text-danger">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-danger">403</p>
        <h1 className="mt-1 text-2xl font-bold text-foreground">{info.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{info.message}</p>
        {reason === "missing_permission" && perm && (
          <p className="mt-2 rounded-md bg-background px-3 py-1.5 font-mono text-xs text-foreground">
            Required permission: {perm}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          {reason === "mfa_required" && (
            <Link
              href="/auth/mfa"
              className="inline-flex items-center justify-center rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep"
            >
              Complete 2FA Verification
            </Link>
          )}
          {portal === "factory" && reason === "no_factory_membership" && (
            <Link
              href="/customer"
              className="inline-flex items-center justify-center rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep"
            >
              Go to Customer Portal
            </Link>
          )}
          {portal === "factory" && reason === "missing_permission" && (
            <Link
              href="/factory"
              className="inline-flex items-center justify-center rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep"
            >
              Back to Factory Overview
            </Link>
          )}
          <Button
            type="button"
            variant={
              portal === "factory" &&
              (reason === "no_factory_membership" || reason === "missing_permission")
                ? "outline"
                : "primary"
            }
            onClick={handleSwitchAccount}
            loading={signingOut}
            fullWidth
            className="gap-2"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{targetLoginLabel}</span>
          </Button>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-background"
          >
            Return Home
          </Link>
        </div>
      </section>
    </main>
  );
}
