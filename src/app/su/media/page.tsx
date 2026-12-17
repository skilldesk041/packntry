import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getServerEnv } from "@/config/env";
import { listMediaAssets } from "@/modules/platform/media-service";

export const metadata: Metadata = {
  title: "Media Library — Super Admin",
  robots: { index: false, follow: false },
};

async function MediaContent() {
  let hasDb = false;
  try {
    hasDb = Boolean(getServerEnv().DATABASE_URL);
  } catch {
    hasDb = false;
  }

  const assets = hasDb ? await listMediaAssets().catch(() => []) : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Media Library</CardTitle>
      </CardHeader>
      <CardContent>
        {assets.length === 0 ? (
          <EmptyState
            title="No Media Assets Uploaded"
            description="Validated PNG, JPEG, and WebP uploads (max 5 MB) are stored via POST /api/su/media."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Filename</th>
                  <th className="py-2 pr-4">MIME Type</th>
                  <th className="py-2 text-right">Size (bytes)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {assets.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-4 font-medium">{a.filename}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs">{a.mimeType}</td>
                    <td className="py-2.5 text-right tabular-nums">{a.byteSize}</td>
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

export default function SuperAdminMediaPage() {
  return (
    <SuperAdminShell pageTitle="Media Library">
      <MediaContent />
    </SuperAdminShell>
  );
}
