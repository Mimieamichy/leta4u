import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { sanitizeRelativeRedirect } from "@/lib/url-safety";

const callbackQuerySchema = z.object({
  code: z.string().min(1).max(512).optional(),
  next: z.string().max(1024).optional(),
});

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const parsed = callbackQuerySchema.safeParse({
    code: searchParams.get("code") ?? undefined,
    next: searchParams.get("next") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
  }

  const safeNext = sanitizeRelativeRedirect(parsed.data.next, "/journal");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}${safeNext}`);
  }

  if (parsed.data.code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(parsed.data.code);
    if (!error) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
