"use client";

import Link from "next/link";
import { Suspense, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    if (!token) {
      setError("Missing or invalid password reset token.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (res.error) {
        setError(res.error.message || "Reset token is invalid or expired.");
        return;
      }
      setDone(true);
    } catch {
      setError("Authentication service is currently unavailable.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="w-full max-w-md rounded-xl border border-border bg-surface p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-foreground">Set New Password</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Choose a strong passphrase (minimum 10 characters).
      </p>
      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {error}
        </div>
      )}
      {done ? (
        <div
          role="status"
          className="mt-4 rounded-lg border border-brand-primary/30 bg-brand-primary/10 p-4 text-sm text-brand-primary"
        >
          Password updated. All prior sessions have been invalidated. Please sign in again.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="new-password" className="block text-sm font-medium text-foreground">
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={10}
              maxLength={128}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {submitting ? "Updating..." : "Update Password"}
          </button>
        </form>
      )}
      <div className="mt-6 border-t border-border pt-4 text-xs">
        <Link href="/" className="text-brand-primary hover:underline">
          Return to Public Website
        </Link>
      </div>
    </section>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <Suspense fallback={<div className="text-sm text-muted-foreground">Loading...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </main>
  );
}
