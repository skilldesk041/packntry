"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

export default function MfaChallengePage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleVerify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await authClient.twoFactor.verifyTotp({
        code: code.trim(),
      });
      if (res.error) {
        setError("Invalid or expired authenticator code.");
        return;
      }
      router.push("/su");
      router.refresh();
    } catch {
      setError("MFA verification failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <section className="w-full max-w-md rounded-xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-foreground">Two-Factor Authentication</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter the 6-digit TOTP code from your authenticator application.
        </p>
        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
          >
            {error}
          </div>
        )}
        <form onSubmit={handleVerify} className="mt-6 space-y-4">
          <div>
            <label htmlFor="mfa-code" className="block text-sm font-medium text-foreground">
              Authenticator Code
            </label>
            <input
              id="mfa-code"
              type="text"
              inputMode="numeric"
              required
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {submitting ? "Verifying..." : "Verify Code"}
          </button>
        </form>
        <div className="mt-6 border-t border-border pt-4 text-xs">
          <Link href="/" className="text-brand-primary hover:underline">
            Return to Public Website
          </Link>
        </div>
      </section>
    </main>
  );
}
