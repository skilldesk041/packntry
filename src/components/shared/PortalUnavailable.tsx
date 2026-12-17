import Link from "next/link";
import type { PortalDefinition } from "@/config/portals";

interface PortalUnavailableProps {
  portal: PortalDefinition;
}

export function PortalUnavailable({ portal }: PortalUnavailableProps) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <section className="w-full max-w-lg rounded-xl border border-border bg-surface p-8 shadow-sm">
        <div className="mb-4 inline-flex items-center rounded-md border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
          Route: {portal.routePrefix} • Status: Unavailable
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{portal.name}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{portal.description}</p>
        <div className="mt-5 rounded-lg border border-border bg-background p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-foreground">
            Phase 01 Foundation Boundary
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {portal.unavailableReason ??
              "This private portal is intentionally unavailable until authentication and authorization are implemented."}
          </p>
        </div>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-brand-primary px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            Return to Public Foundation
          </Link>
        </div>
      </section>
    </main>
  );
}
