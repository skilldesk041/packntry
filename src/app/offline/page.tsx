"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md space-y-5 rounded-xl border border-border bg-white p-8 text-center shadow-sm">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-200">
          <WifiOff className="h-7 w-7" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-foreground">You are offline</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            PacknTry needs an active internet connection to load live prices, stock availability,
            orders, and secure checkout. No offline transactions are submitted.
          </p>
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Button
            onClick={() => window.location.reload()}
            className="bg-[#0E5A36] hover:bg-[#0B472B]"
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Retry Connection
          </Button>
          <Link href="/">
            <Button variant="outline" fullWidth>
              Try Homepage
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
