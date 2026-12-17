"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: "/auth/reset-password",
      });
      if (res.error) {
        setError("Unable to process password reset request.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Authentication service is currently unavailable.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <section className="w-full max-w-md rounded-xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-foreground">Reset Your Password</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your email address to request a single-use password reset link.
        </p>
        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
          >
            {error}
          </div>
        )}
        {submitted ? (
          <div
            role="status"
            className="mt-4 rounded-lg border border-border bg-background p-4 text-sm text-foreground"
          >
            If an account exists for that email address and email delivery is configured, a recovery
            request has been processed.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-email" className="block text-sm font-medium text-foreground">
                Email Address
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Request Password Reset"}
            </button>
          </form>
        )}
        <div className="mt-6 border-t border-border pt-4 text-xs">
          <Link href="/" className="text-brand-primary hover:underline">
            Return to Public Website
          </Link>
        </div>
      </section>
    </main>
  );
}
