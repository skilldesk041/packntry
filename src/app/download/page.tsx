import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { DownloadAppClient } from "@/components/pwa/DownloadAppClient";

export const metadata: Metadata = {
  title: "Download PacknTry App – Windows, Android, iPhone & More",
  description:
    "Install PacknTry on supported desktop and mobile devices for convenient access to factory-direct products, wholesale shopping and order management.",
  alternates: { canonical: "/download" },
};

export default function DownloadAppPage() {
  return (
    <PublicLayout>
      <DownloadAppClient />
    </PublicLayout>
  );
}
