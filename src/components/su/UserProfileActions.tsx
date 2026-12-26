"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

export function UserProfileActions({
  userId,
  status,
  isProtectedAdmin,
}: {
  userId: string;
  status: string;
  isProtectedAdmin: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function callApi(url: string, body: Record<string, unknown>, okText: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) throw new Error(json.error?.message || `Action failed (${res.status})`);
      setFeedback({ type: "ok", text: okText });
      router.refresh();
    } catch (err) {
      setFeedback({ type: "err", text: err instanceof Error ? err.message : "Action failed." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() =>
            callApi(
              "/api/su/users/revoke-sessions",
              { userId, reason: "Revoked from user profile" },
              "All active sessions revoked."
            )
          }
        >
          Revoke All Sessions
        </Button>

        {!isProtectedAdmin && (
          <Button
            type="button"
            variant={status === "active" ? "destructive" : "primary"}
            size="sm"
            disabled={busy}
            onClick={() =>
              callApi(
                "/api/su/users/status",
                {
                  userId,
                  status: status === "active" ? "suspended" : "active",
                  reason: `Toggled from user profile`,
                },
                status === "active" ? "Account suspended." : "Account activated."
              )
            }
          >
            {status === "active" ? "Suspend Account" : "Activate Account"}
          </Button>
        )}
      </div>

      {feedback && (
        <p
          className={`text-xs font-medium ${
            feedback.type === "ok" ? "text-emerald-700" : "text-rose-600"
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}
