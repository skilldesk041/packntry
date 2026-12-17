import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Email Verification",
  robots: { index: false, follow: false },
};

export default function VerifyEmailPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <section className="w-full max-w-md rounded-xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-foreground">Email Verification Required</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your account requires email verification before accessing protected portal features.
          Follow the verification link sent to your registered email address when an email provider
          is configured.
        </p>
        <div className="mt-6 border-t border-border pt-4 text-xs">
          <Link href="/" className="text-brand-primary hover:underline">
            Return to Public Website
          </Link>
        </div>
      </section>
    </main>
  );
}
