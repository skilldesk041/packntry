"use client";

import { ArrowRight, Check, Loader2, Lock, Trash2, UserPlus, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  readRememberedGoogleAccounts,
  removeRememberedGoogleAccount,
  type RememberedGoogleAccount,
} from "@/lib/remembered-google-accounts";
import { cn } from "@/lib/utils";

export type GoogleAuthStatusPhase =
  "idle" | "connecting" | "verifying" | "signing_in" | "cancelled" | "error";

export interface GoogleAuthModalProps {
  open: boolean;
  onClose: () => void;
  phase: GoogleAuthStatusPhase;
  errorMessage: string | null;
  onContinueWithGoogle: (loginHint?: string) => void;
}

const AVATAR_PALETTES = [
  "bg-[#6d28d9] text-white",
  "bg-[#2563eb] text-white",
  "bg-[#0e7490] text-white",
  "bg-[#047857] text-white",
  "bg-[#b45309] text-white",
];

function getInitial(name: string, email: string): string {
  const src = (name.trim() || email.trim() || "A").charAt(0).toUpperCase();
  return src;
}

function getAvatarClass(email: string): string {
  let hash = 0;
  for (let i = 0; i < email.length; i += 1) {
    hash = (hash * 31 + email.charCodeAt(i)) % AVATAR_PALETTES.length;
  }
  return AVATAR_PALETTES[Math.abs(hash)] ?? AVATAR_PALETTES[0]!;
}

function getPhaseLabel(phase: GoogleAuthStatusPhase): string {
  switch (phase) {
    case "connecting":
      return "Connecting to Google...";
    case "verifying":
      return "Verifying your account...";
    case "signing_in":
      return "Signing you in...";
    default:
      return "";
  }
}

export function GoogleAuthModal({
  open,
  onClose,
  phase,
  errorMessage,
  onContinueWithGoogle,
}: GoogleAuthModalProps) {
  const isBusy = phase === "connecting" || phase === "verifying" || phase === "signing_in";

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isBusy) {
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, isBusy, onClose]);

  if (!open) return null;

  return (
    <GoogleAuthModalBody
      onClose={onClose}
      phase={phase}
      errorMessage={errorMessage}
      onContinueWithGoogle={onContinueWithGoogle}
    />
  );
}

function GoogleAuthModalBody({
  onClose,
  phase,
  errorMessage,
  onContinueWithGoogle,
}: Omit<GoogleAuthModalProps, "open">) {
  const [accounts, setAccounts] = useState<RememberedGoogleAccount[]>(() =>
    readRememberedGoogleAccounts()
  );
  const [selectedEmail, setSelectedEmail] = useState<string | null>(
    () => readRememberedGoogleAccounts()[0]?.email ?? null
  );

  const isBusy = phase === "connecting" || phase === "verifying" || phase === "signing_in";
  const selectedAccount = accounts.find((a) => a.email === selectedEmail) ?? null;

  function handleRemoveAccount(email: string) {
    const next = removeRememberedGoogleAccount(email);
    setAccounts(next);
    if (selectedEmail === email) {
      setSelectedEmail(next[0]?.email ?? null);
    }
  }

  function handlePrimaryContinue() {
    if (isBusy) return;
    onContinueWithGoogle(selectedAccount?.email);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="packntry-google-auth-title"
      className="fixed inset-0 z-[var(--z-modal)] flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) {
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-[440px] overflow-hidden rounded-t-3xl border border-border bg-surface shadow-2xl sm:rounded-3xl">
        {/* Soft Green Header Wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#e8f5ec] via-[#f2faf4]/70 to-transparent"
        />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          disabled={isBusy}
          aria-label="Close Google sign-in modal"
          className="absolute right-4 top-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/70 bg-surface/90 text-muted-foreground transition-colors hover:bg-muted-surface hover:text-foreground disabled:opacity-50"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="relative px-6 pb-6 pt-7 sm:px-7">
          {/* Brand Logo */}
          <div className="flex items-center justify-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary font-heading text-base font-extrabold text-white shadow-sm">
              P
            </span>
            <span className="font-heading text-xl font-extrabold tracking-tight text-foreground">
              PacknTry
            </span>
          </div>

          {/* Heading */}
          <div className="mt-4 text-center">
            <h2
              id="packntry-google-auth-title"
              className="font-heading text-2xl font-bold tracking-tight text-foreground"
            >
              Continue with Google
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {accounts.length > 0
                ? "Choose an account to sign in to PacknTry"
                : "Securely sign in to your PacknTry account using Google"}
            </p>
          </div>

          {/* Status / Error Feedback */}
          {isBusy && (
            <div
              role="status"
              aria-live="polite"
              className="mt-4 flex items-center justify-center gap-2.5 rounded-xl border border-emerald-200 bg-[#f2fbf5] px-4 py-2.5 text-sm font-medium text-[#0e5a36]"
            >
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{getPhaseLabel(phase)}</span>
            </div>
          )}

          {(phase === "error" || phase === "cancelled") && errorMessage && (
            <div
              role="alert"
              className={cn(
                "mt-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium sm:text-sm",
                phase === "cancelled"
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-rose-200 bg-rose-50 text-rose-800"
              )}
            >
              {errorMessage}
            </div>
          )}

          {/* Remembered PacknTry Accounts List (only legitimately remembered accounts) */}
          {accounts.length > 0 && (
            <div className="mt-5 space-y-2.5">
              {accounts.map((acc) => {
                const isSelected = selectedEmail === acc.email;
                return (
                  <div
                    key={acc.email}
                    className={cn(
                      "group flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all",
                      isSelected
                        ? "border-brand-primary bg-[#f2fbf5] shadow-sm"
                        : "border-border bg-surface hover:border-brand-primary/40 hover:bg-muted-surface/40"
                    )}
                  >
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setSelectedEmail(acc.email)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      {acc.photoURL ? (
                        <Image
                          src={acc.photoURL}
                          alt={acc.displayName}
                          width={40}
                          height={40}
                          unoptimized
                          className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-border"
                        />
                      ) : (
                        <span
                          className={cn(
                            "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                            getAvatarClass(acc.email)
                          )}
                        >
                          {getInitial(acc.displayName, acc.email)}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {acc.email}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{acc.displayName}</p>
                      </div>
                      {isSelected && (
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-primary text-white">
                          <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemoveAccount(acc.email)}
                      aria-label={`Remove ${acc.email} from this device`}
                      title="Remove from this device"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-60 transition-opacity hover:bg-rose-50 hover:text-rose-600 hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                disabled={isBusy}
                onClick={() => onContinueWithGoogle(undefined)}
                className="flex w-full items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-left text-sm font-medium text-foreground transition-colors hover:border-brand-primary/40 hover:bg-muted-surface/50 disabled:opacity-60"
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted-surface text-foreground">
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>Use another Google account</span>
              </button>
            </div>
          )}

          {/* Primary Action Button */}
          <button
            type="button"
            disabled={isBusy}
            onClick={handlePrimaryContinue}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{getPhaseLabel(phase)}</span>
              </>
            ) : selectedAccount ? (
              <>
                <span>Continue as {selectedAccount.displayName.split(" ")[0]}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            ) : (
              <>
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
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>

          {/* Continue with Email Alternative */}
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="mt-2.5 w-full rounded-xl py-2 text-center text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted-surface/60 hover:text-foreground disabled:opacity-50"
          >
            Continue with Email instead
          </button>

          {/* Footer Security & Legal Links */}
          <div className="mt-3 flex flex-col items-center gap-1.5 border-t border-border/70 pt-3 text-center">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Lock className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
              <span>Secure sign in with Google</span>
            </p>
            <p className="text-[11px] text-muted-foreground">
              By continuing, you agree to PacknTry&apos;s{" "}
              <Link href="/terms" className="font-medium text-brand-primary hover:underline">
                Terms
              </Link>{" "}
              &amp;{" "}
              <Link href="/privacy" className="font-medium text-brand-primary hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
