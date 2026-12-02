import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { validateUploadedFileBytes } from "@/lib/server/file-validation";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { verifySameOrigin } from "@/lib/server/security";

const uploadMetaSchema = z.object({
  journalId: z.string().uuid(),
  kind: z.enum(["photo", "voice"]),
});

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Storage service is not configured." },
      { status: 503 }
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const limit = await checkRateLimit({
      key: `upload:${user.id}`,
      limit: 60,
      windowMs: 15 * 60 * 1000,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Upload rate limit reached. Please wait a moment." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSec) },
        }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const parsedMeta = uploadMetaSchema.safeParse({
      journalId: formData.get("journalId"),
      kind: formData.get("kind"),
    });

    if (!parsedMeta.success || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Invalid upload payload." },
        { status: 400 }
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const validated = validateUploadedFileBytes(bytes, parsedMeta.data.kind);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const { data: canWrite } = await supabase.rpc("can_contribute_to_journal", {
      target_journal_id: parsedMeta.data.journalId,
    });

    if (!canWrite) {
      return NextResponse.json(
        { error: "You do not have permission to upload to this journal." },
        { status: 403 }
      );
    }

    const objectPath = `${parsedMeta.data.journalId}/${user.id}/${crypto.randomUUID()}.${validated.extension}`;
    const { error: uploadError } = await supabase.storage
      .from("journal")
      .upload(objectPath, bytes, {
        contentType: validated.mime,
        upsert: false,
      });

    if (uploadError) {
      console.error("Storage upload error:", uploadError.message);
      return NextResponse.json(
        { error: "Could not store uploaded file." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      path: objectPath,
      mime: validated.mime,
    });
  } catch (err) {
    console.error("Upload route failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "Upload failed. Please try again." },
      { status: 500 }
    );
  }
}
