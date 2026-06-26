import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(value || "")
  );
}

export async function POST(request, { params }) {
  const scanId = params?.scanId;
  if (!isUuid(scanId)) {
    return NextResponse.json({ error: "Invalid scan id." }, { status: 400 });
  }

  const supabase = await createClient();

  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const shareEnabled = Boolean(body?.share);
  const { data, error } = await supabase
    .from("scans")
    .update({
      share_enabled: shareEnabled,
      shared_at: shareEnabled ? new Date().toISOString() : null,
    })
    .eq("id", scanId)
    .eq("user_id", user.id)
    .select("id, share_enabled")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Could not update share settings." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    scan: data,
    shareUrl: shareEnabled ? `${request.nextUrl.origin}/share/${scanId}` : null,
  });
}
