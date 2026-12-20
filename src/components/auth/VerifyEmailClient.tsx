"use client";

import { onAuthStateChanged, sendEmailVerification, type User } from "firebase/auth";
import { CheckCircle2, Mail, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";

const RESEND_COOLDOWN_MS = 5 * 60 * 1000;

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/customer";
  }
  return rawNext;
}

function getStorageKey(uid: string): string {
  return `packntry_verify_resend_${uid}`;
}

function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function VerifyEmailClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = getSafeNextPath(searchParams.get("next"));

  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(() => !isFirebaseConfigured() || !getFirebaseAuth());
  const [remainingMs, setRemainingMs] = useState(0);
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [verifiedRedirecting, setVerifiedRedirecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const completingRef = useRef(false);

  const syncCooldownFromStorage = useCallback((uid: string) => {
    try {
      const raw = window.localStorage.getItem(getStorageKey(uid));
      if (!raw) {
        setRemainingMs(0);
        return;
      }
      const sentAt = Number(raw);
      if (!Number.isFinite(sentAt)) {
        setRemainingMs(0);
        return;
      }
      const elapsed = Date.now() - sentAt;
      setRemainingMs(elapsed < RESEND_COOLDOWN_MS ? RESEND_COOLDOWN_MS - elapsed : 0);
    } catch {
      setRemainingMs(0);
    }
  }, []);

  const completeVerificationAndLogin = useCallback(
    async (user: User) => {
      if (completingRef.current) return;
      completingRef.current = true;
      setVerifiedRedirecting(true);
      setErrorMessage(null);

      try {
        const idToken = await user.getIdToken(true);
        const res = await fetch("/api/auth/firebase-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        });

        if (!res.ok) {
          const payload = (await res.json().catch(() => ({}))) as {
            error?: { message?: string };
          };
          throw new Error(payload.error?.message || "Unable to complete verified login.");
        }

        setInfoMessage("Email verified! Logging you into your portal...");
        router.replace(safeNext);
        router.refresh();
      } catch (err) {
        completingRef.current = false;
        setVerifiedRedirecting(false);
        setErrorMessage(
          err instanceof Error ? err.message : "Unable to finalize verified session."
        );
      }
    },
    [router, safeNext]
  );

  const checkVerificationStatus = useCallback(
    async (userOverride?: User | null) => {
      const auth = getFirebaseAuth();
      const targetUser = userOverride ?? auth?.currentUser ?? fbUser;
      if (!targetUser || completingRef.current) return;

      try {
        await targetUser.reload();
        if (targetUser.emailVerified) {
          await completeVerificationAndLogin(targetUser);
        }
      } catch {
        // Ignore transient network errors during background polling
      }
    },
    [completeVerificationAndLogin, fbUser]
  );

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      return;
    }
    const auth = getFirebaseAuth();
    if (!auth) {
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      setAuthReady(true);
      if (user) {
        syncCooldownFromStorage(user.uid);
        if (user.emailVerified) {
          void completeVerificationAndLogin(user);
        }
      }
    });

    return () => unsubscribe();
  }, [completeVerificationAndLogin, syncCooldownFromStorage]);

  useEffect(() => {
    if (!fbUser || fbUser.emailVerified) return;

    const interval = window.setInterval(() => {
      void checkVerificationStatus(fbUser);
    }, 3000);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void checkVerificationStatus(fbUser);
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [checkVerificationStatus, fbUser]);

  useEffect(() => {
    if (remainingMs <= 0) return;
    const timer = window.setInterval(() => {
      setRemainingMs((prev) => (prev <= 1000 ? 0 : prev - 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [remainingMs]);

  async function handleResendVerification() {
    const auth = getFirebaseAuth();
    const user = auth?.currentUser ?? fbUser;
    if (!user || sending || remainingMs > 0) return;

    setSending(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      await sendEmailVerification(user, {
        url: `${window.location.origin}/auth/verify-email?next=${encodeURIComponent(safeNext)}`,
      });
      const now = Date.now();
      try {
        window.localStorage.setItem(getStorageKey(user.uid), String(now));
      } catch {
        // Ignore storage restrictions
      }
      setRemainingMs(RESEND_COOLDOWN_MS);
      setInfoMessage(
        `Verification link sent to ${user.email}. Please check your Inbox and Spam/Promotions folder.`
      );
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: unknown }).code)
          : "";
      if (code === "auth/too-many-requests") {
        const now = Date.now();
        try {
          window.localStorage.setItem(getStorageKey(user.uid), String(now));
        } catch {
          // Ignore storage restrictions
        }
        setRemainingMs(RESEND_COOLDOWN_MS);
        setErrorMessage(
          "Too many verification requests. Please wait 5 minutes and check your Spam folder."
        );
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : "Unable to send verification email right now."
        );
      }
    } finally {
      setSending(false);
    }
  }

  async function handleManualCheck() {
    setChecking(true);
    setErrorMessage(null);
    await checkVerificationStatus();
    if (!completingRef.current) {
      setInfoMessage(
        "Email is not verified yet. Once you click the link on your phone or inbox, this page will log you in automatically."
      );
    }
    setChecking(false);
  }

  const loginPath = safeNext.startsWith("/factory")
    ? "/factory/login"
    : safeNext.startsWith("/saas")
      ? "/saas/login"
      : "/customer/login";

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <section className="w-full max-w-md rounded-xl border border-border bg-surface p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-light text-brand-primary">
            {verifiedRedirecting ? (
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Mail className="h-5 w-5" aria-hidden="true" />
            )}
          </span>
          <div>
            <h1 className="text-xl font-bold text-foreground">
              {verifiedRedirecting ? "Email Verified" : "Email Verification Required"}
            </h1>
            {fbUser?.email && (
              <p className="text-xs font-medium text-muted-foreground">{fbUser.email}</p>
            )}
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {verifiedRedirecting
            ? "Your email has been verified. Redirecting you to your portal automatically..."
            : "Please verify your email address using the link sent to your inbox (also check Spam/Promotions). As soon as you verify on your phone or browser, this page will automatically log you in."}
        </p>

        {errorMessage && (
          <InlineAlert variant="error" className="mt-4">
            {errorMessage}
          </InlineAlert>
        )}

        {infoMessage && (
          <InlineAlert variant="success" className="mt-4">
            {infoMessage}
          </InlineAlert>
        )}

        {authReady && fbUser && !verifiedRedirecting && (
          <div className="mt-6 space-y-3">
            <Button
              type="button"
              onClick={handleResendVerification}
              loading={sending}
              disabled={remainingMs > 0 || sending}
              fullWidth
            >
              {remainingMs > 0
                ? `Resend available in ${formatCountdown(remainingMs)}`
                : "Resend Verification Email"}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={handleManualCheck}
              loading={checking}
              fullWidth
              className="gap-2"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>I&apos;ve Verified — Check Now</span>
            </Button>
          </div>
        )}

        {authReady && !fbUser && (
          <div className="mt-6">
            <Link
              href={loginPath}
              className="inline-flex w-full items-center justify-center rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep"
            >
              Sign In to Resend Verification Email
            </Link>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-xs">
          <Link href={loginPath} className="font-medium text-brand-primary hover:underline">
            Back to Login
          </Link>
          <Link href="/" className="text-muted-foreground hover:text-foreground hover:underline">
            Return to Public Website
          </Link>
        </div>
      </section>
    </main>
  );
}
