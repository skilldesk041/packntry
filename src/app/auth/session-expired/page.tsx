import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Session Expired",
  robots: { index: false, follow: false },
};

export default function SessionExpiredPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <section className="w-full max-w-md rounded-xl border border-border bg-surface p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-foreground">Session Expired</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your session has expired or been revoked. Please sign in again to continue.
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-brand-primary px-4 py-2 text-sm font-medium text-white"
          >
            Return Home
          </Link>
        </div>
      </section>
    </main>
  );
}
