"use client";

import Link from "next/link";
import { useState } from "react";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { InlineAlert } from "@/components/feedback/Feedback";
import type { LeadStage } from "@/server/db/schema";

export interface PipelineLeadCard {
  id: string;
  leadCode: string;
  contactName: string;
  businessName: string | null;
  productInterestSummary: string | null;
  priority: string;
  stage: LeadStage;
  version: number;
}

const PIPELINE_COLUMNS: { id: LeadStage; label: string }[] = [
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "qualified", label: "Qualified" },
  { id: "requirement_confirmed", label: "Requirement Confirmed" },
  { id: "pricing_discussion", label: "Pricing Discussion" },
  { id: "negotiation", label: "Negotiation" },
  { id: "converted", label: "Converted" },
  { id: "lost", label: "Lost" },
];

export function CrmPipelineBoard({ initialLeads }: { initialLeads: PipelineLeadCard[] }) {
  const [leads, setLeads] = useState(initialLeads);
  const [error, setError] = useState<string | null>(null);

  async function moveLead(lead: PipelineLeadCard, toStage: LeadStage) {
    if (lead.stage === toStage) return;
    setError(null);
    let reason: string | undefined;
    if (toStage === "lost") {
      const promptVal = window.prompt("Enter reason for marking this lead as Lost:");
      if (!promptVal || promptVal.trim().length < 3) {
        setError("Lost reason (at least 3 characters) is required.");
        return;
      }
      reason = promptVal.trim();
    }

    const snapshot = leads;
    setLeads((prev) =>
      prev.map((l) => (l.id === lead.id ? { ...l, stage: toStage, version: l.version + 1 } : l))
    );

    try {
      const res = await fetch("/api/factory/crm/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: lead.id,
          toStage,
          expectedVersion: lead.version,
          reason,
        }),
      });
      const data = (await res.json()) as {
        lead?: PipelineLeadCard;
        error?: { message?: string };
      };
      if (!res.ok || !data.lead) {
        setLeads(snapshot);
        setError(data.error?.message || "Unable to update lead stage.");
        return;
      }
      setLeads((prev) => prev.map((l) => (l.id === lead.id ? data.lead! : l)));
    } catch {
      setLeads(snapshot);
      setError("Network error while updating pipeline stage.");
    }
  }

  return (
    <div className="space-y-4">
      {error && <InlineAlert variant="error">{error}</InlineAlert>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PIPELINE_COLUMNS.map((col) => {
          const colLeads = leads.filter((l) => l.stage === col.id);
          return (
            <div
              key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const leadId = e.dataTransfer.getData("text/plain");
                const found = leads.find((l) => l.id === leadId);
                if (found) void moveLead(found, col.id);
              }}
              className="flex min-h-64 flex-col rounded-[var(--radius-lg)] border border-border bg-surface p-3"
            >
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  {col.label}
                </h2>
                <span className="rounded-full bg-muted-surface px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                  {colLeads.length}
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                {colLeads.map((lead) => (
                  <div
                    key={lead.id}
                    draggable={lead.stage !== "converted"}
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", lead.id)}
                    className="rounded-[var(--radius-md)] border border-border bg-background p-3 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/factory/crm/leads/${lead.id}`}
                        className="font-mono text-xs font-semibold text-brand-primary hover:underline"
                      >
                        {lead.leadCode}
                      </Link>
                      <CrmStatusPill status={lead.priority} />
                    </div>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      {lead.businessName || lead.contactName}
                    </p>
                    {lead.productInterestSummary && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {lead.productInterestSummary}
                      </p>
                    )}
                    <div className="mt-2.5">
                      <label className="sr-only" htmlFor={`stage-${lead.id}`}>
                        Change stage for {lead.leadCode}
                      </label>
                      <select
                        id={`stage-${lead.id}`}
                        value={lead.stage}
                        disabled={lead.stage === "converted"}
                        onChange={(e) => void moveLead(lead, e.target.value as LeadStage)}
                        className="h-8 w-full rounded border border-border bg-surface px-2 text-xs text-foreground"
                      >
                        {PIPELINE_COLUMNS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
                {colLeads.length === 0 && (
                  <p className="py-6 text-center text-xs text-muted-foreground">No leads</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
