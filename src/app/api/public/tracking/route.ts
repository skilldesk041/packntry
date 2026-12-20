import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { getPublicTrackingByToken } from "@/modules/manufacturing/logistics-service";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const trackingNumber = url.searchParams.get("trackingNumber") ?? "";
    const token = url.searchParams.get("token") ?? "";
    const tracking = await getPublicTrackingByToken(trackingNumber, token);
    return NextResponse.json({ tracking });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
