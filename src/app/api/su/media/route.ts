import { NextResponse } from "next/server";
import { z } from "zod";
import { handleAdminMutation } from "@/app/api/su/_helpers";
import { deleteMediaAsset, uploadValidatedMedia } from "@/modules/platform/media-service";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const altText = formData.get("altText");

    if (!(file instanceof File)) {
      throw new ValidationError("A valid image file is required.");
    }

    const arrayBuffer = await file.arrayBuffer();
    const result = await uploadValidatedMedia({
      fileBytes: new Uint8Array(arrayBuffer),
      originalFilename: file.name,
      altText: typeof altText === "string" ? altText : undefined,
    });

    return NextResponse.json(
      { ok: true, data: result },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

export async function DELETE(request: Request) {
  return handleAdminMutation(
    request,
    z.object({ assetId: z.string().uuid() }),
    async ({ assetId }) => deleteMediaAsset(assetId)
  );
}
