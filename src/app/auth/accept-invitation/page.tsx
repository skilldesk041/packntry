import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Accept Factory Invitation",
  robots: { index: false, follow: false },
};

export default function AcceptInvitationPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <section className="w-full max-w-md rounded-xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-foreground">Factory Employee Invitation</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Factory onboarding is invitation-only. Sign in with your invited email address to accept
          an active organization invitation.
        </p>
        <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-xs">
          <Link href="/factory/login" className="font-medium text-brand-primary hover:underline">
            Sign in to Factory Portal
          </Link>
          <Link href="/" className="text-muted-foreground hover:underline">
            Public Website
          </Link>
        </div>
      </section>
    </main>
  );
}
