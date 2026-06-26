import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runLocalScan, validateRequestedTarget } from "@/lib/scanner-runtime";
import { persistScanRecord } from "@/lib/scan-pipeline";

export const runtime = "nodejs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";

function lineVariant(text) {
  if (text.startsWith("[+]")) return "ok";
  if (text.startsWith("[.]")) return "dim";
  if (text.startsWith("[*]")) return "dim";
  return "out";
}

export async function POST(request) {
  let requestedTarget = "";
  try {
    const body = await request.json();
    requestedTarget = typeof body?.target === "string" ? body.target : "";
  } catch {
    requestedTarget = "";
  }

  const validation = validateRequestedTarget(requestedTarget);
  if (!validation.ok) {
    return NextResponse.json(
      {
        error: validation.message,
        lines: [validation.message],
      },
      { status: 403 }
    );
  }

  const supabase = await createClient();

  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and a public Supabase key to .env.local.",
      },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
      };

      try {
        const scanResult = await runLocalScan({
          target: requestedTarget,
          onProgress: (line) => {
            send({
              type: "line",
              line,
              variant: lineVariant(line),
            });
          },
        });

        if (!scanResult.ok) {
          send({ type: "error", message: scanResult.error });
          send({ type: "done", ok: false });
          return;
        }

        const { targets, findings: rawFindings } = scanResult;
        let announcedAnalysis = false;

        const result = await persistScanRecord({
          supabase,
          userId: user.id,
          agentId: "browser-local",
          targetIp: targets.join(", ").slice(0, 500),
          rawFindings,
          onAnalysis: async (analysisRow) => {
            if (!announcedAnalysis) {
              announcedAnalysis = true;
              send({
                type: "line",
                line: "[*] Mapping services to CVE database...",
                variant: "dim",
              });
            }
            send({
              type: "analysis",
              group: analysisRow,
            });
          },
        });

        send({
          type: "line",
          line: `[ok] Scan persisted | id ${result.scan.id}`,
          variant: "ok",
        });
        send({
          type: "done",
          ok: true,
          scanId: result.scan.id,
        });
      } catch (error) {
        send({
          type: "error",
          message: error?.message || "Scan pipeline failed",
        });
        send({ type: "done", ok: false });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
