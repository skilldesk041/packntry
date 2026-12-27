"use client";

import { GoogleAuthProvider, signInWithPopup, signInWithRedirect } from "firebase/auth";
import { ShieldCheck, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { invalidateClientCustomerSession } from "@/lib/customer-session-client";
import { rememberGoogleAccount } from "@/lib/remembered-google-accounts";

export interface QuickLoginModalProps {
  open: boolean;
  onClose: () => void;
  redirectTo?: string;
  title?: string;
  description?: string;
  onSuccess?: () => void;
}

export function QuickLoginModal({
  open,
  onClose,
  redirectTo = "/customer/checkout",
  title = "Quick Sign In to Checkout",
  description = "Continue with Google to instantly create your Packntry account and place your order. Your cart items are saved.",
  onSuccess,
}: QuickLoginModalProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const firebaseReady = isFirebaseConfigured();

  async function handleGoogleLogin() {
    if (submitting) return;
    const fbAuth = getFirebaseAuth();
    if (!fbAuth) {
      setErrorMessage("Google sign-in is currently unavailable. Please use email login.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const cred = await signInWithPopup(fbAuth, provider);
      const idToken = await cred.user.getIdToken(true);

      const res = await fetch("/api/auth/firebase-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken,
          portal: "customer",
          intent: "customer_register",
        }),
      });

      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        if (res.status === 403) {
          await fbAuth.signOut().catch(() => undefined);
        }
        setErrorMessage(payload.error?.message || "Unable to complete sign-in. Please try again.");
        return;
      }

      rememberGoogleAccount({
        email: cred.user.email,
        displayName: cred.user.displayName,
        photoURL: cred.user.photoURL,
      });

      setStatusMessage(
        `Signed in as ${cred.user.displayName || cred.user.email}. Taking you to checkout...`
      );
      invalidateClientCustomerSession();
      onSuccess?.();
      onClose();
      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: unknown }).code)
          : "";
      if (code === "auth/popup-blocked") {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        await signInWithRedirect(fbAuth, provider);
        return;
      }
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        setErrorMessage("Sign-in popup was closed before completing.");
      } else if (code === "auth/operation-not-allowed") {
        setErrorMessage("Google sign-in is not enabled in Firebase Console yet.");
      } else if (code === "auth/unauthorized-domain") {
        setErrorMessage("This domain is not authorized for Google sign-in.");
      } else {
        setErrorMessage(err instanceof Error ? err.message : "Unable to sign in with Google.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={title} description={description} size="sm">
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-lg border border-emerald-200/80 bg-[#F2FBF5] px-3.5 py-2.5 text-xs text-[#0E5A36]">
          <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Your cart &amp; selected quantities remain intact during sign-in.</span>
        </div>

        {errorMessage && <InlineAlert variant="error">{errorMessage}</InlineAlert>}
        {statusMessage && <InlineAlert variant="success">{statusMessage}</InlineAlert>}

        {firebaseReady && (
          <Button
            type="button"
            fullWidth
            size="lg"
            loading={submitting}
            onClick={handleGoogleLogin}
            className="gap-2.5 bg-[#0E5A36] text-white hover:bg-[#0B472B]"
          >
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
            </span>
            <span>Continue with Google</span>
          </Button>
        )}

        <div className="relative flex items-center py-0.5">
          <div className="flex-grow border-t border-border" />
          <span className="mx-3 shrink text-[11px] uppercase tracking-wider text-muted-foreground">
            or
          </span>
          <div className="flex-grow border-t border-border" />
        </div>

        <Link
          href={`/customer/login?next=${encodeURIComponent(redirectTo)}`}
          className="block"
          onClick={onClose}
        >
          <Button type="button" variant="outline" fullWidth size="md">
            Sign in with Email &amp; Password
          </Button>
        </Link>

        <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-[#0E5A36]" aria-hidden="true" />
          <span>Secure customer account. New users are registered automatically.</span>
        </p>
      </div>
    </Dialog>
  );
}
