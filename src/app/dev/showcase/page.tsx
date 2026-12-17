import { notFound } from "next/navigation";
import { ShowcaseClient } from "@/app/dev/showcase/ShowcaseClient";

export default function DesignSystemShowcasePage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <ShowcaseClient />;
}
