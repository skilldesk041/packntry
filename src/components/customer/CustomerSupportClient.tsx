"use client";

import { MessageSquare, Plus, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { EmptyState, InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";

export interface SupportTicketItem {
  id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  messages: Array<{ id: string; senderRole: string; body: string; createdAt: string }>;
}

export function CustomerSupportClient({ initialTickets }: { initialTickets: SupportTicketItem[] }) {
  const [tickets, setTickets] = useState(initialTickets);
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("order");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  async function refresh() {
    const res = await fetch("/api/customer/support");
    const json = (await res.json().catch(() => ({}))) as { data?: SupportTicketItem[] };
    if (Array.isArray(json.data)) setTickets(json.data);
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/customer/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subject.trim(),
          category,
          description: description.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) throw new Error(json.error?.message || "Failed to create ticket.");
      setSubject("");
      setDescription("");
      setShowForm(false);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create ticket.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReply(ticketId: string) {
    const body = (replyDrafts[ticketId] ?? "").trim();
    if (body.length < 2) return;
    const res = await fetch("/api/customer/support", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId, body }),
    });
    if (res.ok) {
      setReplyDrafts((prev) => ({ ...prev, [ticketId]: "" }));
      await refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Raise a support ticket for orders, payments, delivery, returns, or account help.
        </p>
        <Button
          size="sm"
          onClick={() => setShowForm((v) => !v)}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          {showForm ? "Cancel" : "New Support Ticket"}
        </Button>
      </div>

      {error && <InlineAlert variant="error">{error}</InlineAlert>}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Create Support Ticket</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Subject" required>
                  {(p) => (
                    <Input
                      {...p}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Brief summary of your issue"
                      required
                    />
                  )}
                </FormField>
                <FormField label="Category" required>
                  {(p) => (
                    <select
                      {...p}
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm text-foreground"
                    >
                      <option value="order">Order Issue</option>
                      <option value="payment">Payment / Invoice</option>
                      <option value="delivery">Delivery &amp; Tracking</option>
                      <option value="return">Returns &amp; Refunds</option>
                      <option value="bulk_quote">Bulk Quotation</option>
                      <option value="account">Account</option>
                      <option value="other">Other</option>
                    </select>
                  )}
                </FormField>
              </div>
              <FormField label="Description" required>
                {(p) => (
                  <textarea
                    {...p}
                    rows={4}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Share order numbers or details so our team can assist faster."
                    className="w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2 text-sm text-foreground"
                  />
                )}
              </FormField>
              <Button type="submit" loading={busy}>
                Submit Ticket
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {tickets.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              title="No Support Tickets"
              description="Need help with an order or payment? Click 'New Support Ticket' to start a conversation."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {tickets.map((t) => (
            <Card key={t.id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
                <div>
                  <p className="font-mono text-xs text-muted-foreground">{t.ticketNumber}</p>
                  <CardTitle className="text-base">{t.subject}</CardTitle>
                </div>
                <StatusBadge
                  status={t.status === "resolved" || t.status === "closed" ? "active" : "pending"}
                  label={t.status.replaceAll("_", " ")}
                />
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2 rounded-[var(--radius-md)] bg-muted-surface/60 p-3">
                  {t.messages.map((m) => (
                    <div key={m.id} className="text-sm">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-brand-primary">
                        <MessageSquare className="h-3 w-3" aria-hidden="true" />
                        {m.senderRole === "support" ? "Packntry Support" : "You"}
                      </span>
                      <p className="mt-0.5 text-foreground">{m.body}</p>
                    </div>
                  ))}
                </div>
                {t.status !== "closed" && (
                  <div className="flex gap-2">
                    <Input
                      placeholder="Write a reply..."
                      value={replyDrafts[t.id] ?? ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReply(t.id)}
                      leftIcon={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Reply
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
