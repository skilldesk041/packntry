import type { Metadata } from "next";
import { desc, ilike } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getServerEnv } from "@/config/env";
import { getSession } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import { publicEnquiries } from "@/server/db/schema";

export const metadata: Metadata = {
  title: "My Enquiries — Customer Portal",
  robots: { index: false, follow: false },
};

async function CustomerEnquiriesContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Fenquiries");
  }

  let enquiries: {
    id: string;
    referenceNumber: string;
    subject: string | null;
    message: string;
    status: string;
    createdAt: Date;
  }[] = [];

  try {
    if (getServerEnv().DATABASE_URL) {
      const db = getDb();
      enquiries = await db
        .select({
          id: publicEnquiries.id,
          referenceNumber: publicEnquiries.referenceNumber,
          subject: publicEnquiries.subject,
          message: publicEnquiries.message,
          status: publicEnquiries.status,
          createdAt: publicEnquiries.createdAt,
        })
        .from(publicEnquiries)
        .where(ilike(publicEnquiries.email, session.email))
        .orderBy(desc(publicEnquiries.createdAt))
        .limit(50);
    }
  } catch {
    enquiries = [];
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>My Enquiries ({enquiries.length})</CardTitle>
        <Link href="/contact" target="_blank">
          <Button size="sm" variant="outline">
            Submit New Enquiry
          </Button>
        </Link>
      </CardHeader>
      <CardContent>
        {enquiries.length === 0 ? (
          <EmptyState
            title="No Enquiries Found"
            description={`Enquiries submitted using ${session.email} will appear here automatically.`}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Reference</th>
                  <th className="py-2 pr-4">Subject</th>
                  <th className="py-2 pr-4">Message</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {enquiries.map((enq) => (
                  <tr key={enq.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{enq.referenceNumber}</td>
                    <td className="py-2.5 pr-4 font-medium">{enq.subject || "General Enquiry"}</td>
                    <td className="max-w-xs truncate py-2.5 pr-4 text-muted-foreground">
                      {enq.message}
                    </td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge
                        status={enq.status === "responded" ? "active" : "pending"}
                        label={enq.status}
                      />
                    </td>
                    <td className="py-2.5 font-mono text-xs text-muted-foreground">
                      {enq.createdAt.toISOString().slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function CustomerEnquiriesPage() {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading enquiries...</div>}
    >
      <CustomerEnquiriesContent />
    </Suspense>
  );
}
