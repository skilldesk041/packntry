import type { Metadata } from "next";
import { Suspense } from "react";
import { AccessDeniedClient } from "@/components/auth/AccessDeniedClient";

export const metadata: Metadata = {
  title: "Access Denied",
  robots: { index: false, follow: false },
};

export default function AccessDeniedPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-background text-sm text-muted-foreground">
          Loading access details...
        </main>
      }
    >
      <AccessDeniedClient />
    </Suspense>
  );
}
