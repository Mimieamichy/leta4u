import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { getClientIp, verifySameOrigin } from "@/lib/server/security";
import { sanitizeRelativeRedirect } from "@/lib/url-safety";

const signupSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
  next: z.string().optional(),
});

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Authentication service is not configured." },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const limit = await checkRateLimit({
    key: `auth:signup:${ip}`,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many sign-up attempts. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a valid name, email, and password (8+ characters)." },
      { status: 400 }
    );
  }

  try {
    const { origin } = new URL(request.url);
    const safeNext = sanitizeRelativeRedirect(parsed.data.next, "/journal");
    const supabase = await createSupabaseServerClient();

    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { full_name: parsed.data.displayName },
        emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
      },
    });

    if (error) {
      return NextResponse.json(
        {
          error:
            "Unable to complete sign up. Please check your details and try again.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      hasSession: Boolean(data.session),
    });
  } catch (err) {
    console.error("Signup route failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again." },
      { status: 500 }
    );
  }
}
