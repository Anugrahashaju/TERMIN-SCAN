import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { persistScanRecord, sanitizeAgentFinding } from "@/lib/scan-pipeline";
import { consumeRateLimit } from "@/lib/rate-limit";
import {
  hashAgentKey,
  isPrivateIpv4,
  sanitizeAgentId,
  sanitizePrivateTargetList,
  sanitizeText,
} from "@/lib/security";

export const runtime = "nodejs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";

function readAgentKey(request) {
  const auth = request.headers.get("authorization") || "";
  if (auth.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  return request.headers.get("x-agent-key") || "";
}

export async function POST(request) {
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Server-side ingest requires SUPABASE_SERVICE_ROLE_KEY." },
      { status: 503 }
    );
  }

  const agentKey = readAgentKey(request);
  if (!agentKey) {
    return NextResponse.json({ error: "Missing agent key." }, { status: 401 });
  }

  const keyHash = hashAgentKey(agentKey);
  const rate = consumeRateLimit(keyHash);
  if (!rate.ok) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait before sending another scan." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000))),
        },
      }
    );
  }

  const { data: credential, error: credentialError } = await admin
    .from("agent_keys")
    .select("id, user_id, agent_id, label")
    .eq("key_hash", keyHash)
    .maybeSingle();

  if (credentialError || !credential) {
    return NextResponse.json({ error: "Invalid agent key." }, { status: 401 });
  }

  let payload = {};
  try {
    payload = await request.json();
  } catch {
    payload = {};
  }

  const rawFindings = Array.isArray(payload?.findings)
    ? payload.findings.map(sanitizeAgentFinding).filter(Boolean)
    : [];
  const requestedTargetIp = sanitizeText(
    payload?.target_ip || payload?.targets?.join(", ") || "127.0.0.1",
    500
  );
  const targetList = sanitizePrivateTargetList(requestedTargetIp);
  const agentId =
    sanitizeAgentId(payload?.agent_id) ||
    sanitizeAgentId(credential.agent_id) ||
    "remote-agent";

  if (!rawFindings.length) {
    return NextResponse.json(
      { error: "No valid findings were supplied by the agent." },
      { status: 400 }
    );
  }

  if (requestedTargetIp && !targetList.length) {
    return NextResponse.json(
      { error: "Access Denied: only localhost and private LAN targets may be ingested." },
      { status: 403 }
    );
  }

  const hasPublicHost = rawFindings.some(
    (row) => row.host && !isPrivateIpv4(row.host)
  );

  if (hasPublicHost) {
    return NextResponse.json(
      { error: "Access Denied: agent findings must only contain private or loopback hosts." },
      { status: 403 }
    );
  }

  try {
    const result = await persistScanRecord({
      supabase: admin,
      userId: credential.user_id,
      agentId,
      targetIp: targetList.join(", ") || "127.0.0.1",
      rawFindings,
    });

    await admin
      .from("agent_keys")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", credential.id);

    return NextResponse.json({
      ok: true,
      scanId: result.scan.id,
      findingCount: result.enriched.length,
      rawFindingCount: result.rawFindings.length,
      agentId: result.scan.agent_id,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || "Ingest failed." },
      { status: 500 }
    );
  }
}
