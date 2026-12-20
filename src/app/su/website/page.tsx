import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { MeraVyaparPromoAdminForm } from "@/components/su/MeraVyaparPromoAdminForm";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getMeraVyaparPromotionConfig } from "@/modules/commerce/mera-vyapar-promo.server";
import { listCmsPages } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Website CMS — Super Admin",
  robots: { index: false, follow: false },
};

async function WebsiteCmsContent() {
  const [pages, promoConfig] = await Promise.all([listCmsPages(), getMeraVyaparPromotionConfig()]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Mera Vyapar Business Software Promotion</CardTitle>
        </CardHeader>
        <CardContent>
          <MeraVyaparPromoAdminForm initialConfig={promoConfig} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Website CMS Pages</CardTitle>
        </CardHeader>
        <CardContent>
          {pages.length === 0 ? (
            <EmptyState
              title="No CMS Pages Saved"
              description="CMS pages (about, manufacturing, quality, privacy, terms) can be created via POST /api/su/cms."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">Slug</th>
                    <th className="py-2 pr-4">Title</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pages.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs">{p.slug}</td>
                      <td className="py-2.5 pr-4 font-medium">{p.title}</td>
                      <td className="py-2.5">
                        <StatusBadge
                          status={
                            p.status === "published"
                              ? "active"
                              : p.status === "draft"
                                ? "pending"
                                : "inactive"
                          }
                          label={p.status}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function SuperAdminWebsitePage() {
  return (
    <SuperAdminShell pageTitle="Website CMS">
      <WebsiteCmsContent />
    </SuperAdminShell>
  );
}
