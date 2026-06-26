import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateAgentKey, hashAgentKey, randomAgentId, sanitizeText } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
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

  const label = sanitizeText(body?.label || "Remote agent", 80) || "Remote agent";
  const agentKey = generateAgentKey();
  const agentId = randomAgentId();

  const { data, error } = await supabase
    .from("agent_keys")
    .insert({
      user_id: user.id,
      label,
      agent_id: agentId,
      key_hash: hashAgentKey(agentKey),
    })
    .select("id, label, agent_id, created_at")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Could not generate an agent key." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    agentKey,
    agent: data,
  });
}
