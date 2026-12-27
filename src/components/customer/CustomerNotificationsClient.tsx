"use client";

import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useCustomerPortal } from "@/components/customer/CustomerPortalContext";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  linkHref: string | null;
  isRead: boolean;
  createdAt: string;
}

export function CustomerNotificationsClient({ initial }: { initial: NotificationItem[] }) {
  const [items, setItems] = useState(initial);
  const { adjustUnreadNotifications, setUnreadNotifications } = useCustomerPortal();
  const unreadCount = items.filter((n) => !n.isRead).length;

  async function markOne(id: string) {
    const res = await fetch("/api/customer/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId: id }),
    });
    if (res.ok) {
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      adjustUnreadNotifications(-1);
    }
  }

  async function markAll() {
    const res = await fetch("/api/customer/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    if (res.ok) {
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotifications(0);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-brand-primary" aria-hidden="true" />
          <span>Notifications ({unreadCount} unread)</span>
        </CardTitle>
        {unreadCount > 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={markAll}
            leftIcon={<CheckCheck className="h-4 w-4" aria-hidden="true" />}
          >
            Mark All Read
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState
            title="No Notifications Yet"
            description="Order updates, return status changes, and support replies will appear here."
          />
        ) : (
          <ul className="divide-y divide-border">
            {items.map((n) => (
              <li
                key={n.id}
                className={`flex flex-wrap items-start justify-between gap-3 py-3.5 ${
                  n.isRead ? "opacity-75" : ""
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    {!n.isRead && (
                      <span className="h-2 w-2 rounded-full bg-brand-primary" aria-hidden="true" />
                    )}
                    <p className="text-sm font-semibold text-foreground">{n.title}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">{n.message}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {n.createdAt.slice(0, 10)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {n.linkHref && (
                    <Link
                      href={n.linkHref}
                      className="text-xs font-medium text-brand-primary hover:underline"
                    >
                      View →
                    </Link>
                  )}
                  {!n.isRead && (
                    <Button size="sm" variant="ghost" onClick={() => markOne(n.id)}>
                      Mark Read
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
