import Link from "next/link";
import type { ReactNode } from "react";
import { APP_IDENTITY } from "@/config/app";

interface RootShellProps {
  children: ReactNode;
}

export function RootShell({ children }: RootShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="text-lg font-bold tracking-tight text-brand-primary">
            {APP_IDENTITY.name}
          </Link>
          <span className="rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground">
            Phase 01 Foundation
          </span>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>{APP_IDENTITY.name} Platform Foundation</span>
          <span>Manufacturing &amp; Commerce • Mera Vyapar SaaS</span>
        </div>
      </footer>
    </div>
  );
}
