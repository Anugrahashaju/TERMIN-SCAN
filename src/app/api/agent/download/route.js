import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function buildAgentScript(origin) {
  return `#!/usr/bin/env node
const net = require("node:net");
const os = require("node:os");

const ENDPOINT = process.env.TERMINSCAN_ENDPOINT || "${origin}/api/ingest";
const AGENT_KEY = process.env.TERMINSCAN_AGENT_KEY || "";
const AGENT_ID = process.env.TERMINSCAN_AGENT_ID || os.hostname().replace(/\\s+/g, "-").toLowerCase();
const TARGET = process.env.TERMINSCAN_TARGET || "";
const CONNECT_MS = 450;
const BANNER_MS = 1200;

function parseIPv4(ip) {
  if (!/^\\d{1,3}(\\.\\d{1,3}){3}$/.test(ip || "")) return null;
  const parts = ip.split(".").map(Number);
  return parts.every((part) => part >= 0 && part <= 255) ? parts : null;
}

function isPrivateIPv4(ip) {
  const p = parseIPv4(ip);
  if (!p) return false;
  const [a, b] = p;
  return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

function inSame24Subnet(ipA, ipB) {
  const a = parseIPv4(ipA);
  const b = parseIPv4(ipB);
  if (!a || !b) return false;
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

function localTargets() {
  const targets = new Set(["127.0.0.1"]);
  const nets = os.networkInterfaces();
  for (const key of Object.keys(nets)) {
    for (const item of nets[key] || []) {
      if (item.family === "IPv4" && !item.internal && isPrivateIPv4(item.address)) {
        targets.add(item.address);
      }
    }
  }
  return [...targets];
}

function resolveTargets(target) {
  const requested = String(target || "").trim();
  const locals = localTargets();

  if (!requested) {
    return locals;
  }

  if (!parseIPv4(requested)) {
    throw new Error("Access Denied: provide a valid IPv4 target.");
  }

  if (!isPrivateIPv4(requested)) {
    throw new Error("Access Denied: the downloadable agent only scans localhost and private LAN targets.");
  }

  if (locals.includes(requested)) {
    return [requested];
  }

  const sameSubnet = locals.some((localIp) => inSame24Subnet(localIp, requested));
  if (!sameSubnet) {
    throw new Error("Access Denied: target is outside the agent's detected local private subnet.");
  }

  return [requested];
}

function guessService(port) {
  const names = {
    21: "ftp",
    22: "ssh",
    25: "smtp",
    53: "dns",
    80: "http",
    110: "pop3",
    143: "imap",
    443: "https",
    445: "smb",
    5432: "postgresql",
    8080: "http-alt",
  };
  return names[port] || "tcp";
}

function tryBanner(socket, port) {
  return new Promise((resolve) => {
    let buf = "";
    const done = (() => {
      let finished = false;
      return (result) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        socket.removeAllListeners();
        try {
          socket.destroy();
        } catch {}
        resolve(result);
      };
    })();

    const timer = setTimeout(() => done(buf.trim().slice(0, 512) || null), BANNER_MS);
    socket.setEncoding("utf8");
    socket.on("data", (chunk) => {
      buf += chunk;
      if (buf.length >= 512) done(buf.trim().slice(0, 512));
    });
    socket.on("error", () => done(buf.trim() || null));

    if ([80, 8080, 8000, 8888].includes(port)) {
      setTimeout(() => {
        try {
          socket.write("GET / HTTP/1.0\\r\\nHost: localhost\\r\\n\\r\\n");
        } catch {
          done(buf.trim() || null);
        }
      }, 40);
    }
  });
}

function probePort(host, port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;

    const finish = (payload) => {
      if (settled) return;
      settled = true;
      clearTimeout(connectTimer);
      try {
        socket.destroy();
      } catch {}
      resolve(payload);
    };

    const connectTimer = setTimeout(() => finish({ open: false }), CONNECT_MS);
    socket.setTimeout(CONNECT_MS + BANNER_MS + 500);
    socket.once("connect", async () => {
      clearTimeout(connectTimer);
      const banner = await tryBanner(socket, port);
      finish({ open: true, banner });
    });
    socket.once("error", () => finish({ open: false }));
    socket.once("timeout", () => finish({ open: false }));
    socket.connect(port, host);
  });
}

async function mapPool(items, limit, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await fn(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

async function scanHost(host) {
  const ports = Array.from({ length: 1024 }, (_, index) => index + 1);
  const results = await mapPool(ports, 80, async (port) => {
    const result = await probePort(host, port);
    if (!result.open) return null;
    return {
      host,
      port,
      service: guessService(port),
      version: result.banner ? result.banner.replace(/\\s+/g, " ").trim().slice(0, 256) : "",
      banner: result.banner || "",
    };
  });
  return results.filter(Boolean);
}

async function main() {
  if (!AGENT_KEY) {
    throw new Error("Set TERMINSCAN_AGENT_KEY before running the agent.");
  }

  const targets = resolveTargets(TARGET);
  const findings = [];
  for (const host of targets) {
    console.log("[*] Scanning", host);
    const rows = await scanHost(host);
    findings.push(...rows);
  }

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + AGENT_KEY,
    },
    body: JSON.stringify({
      agent_id: AGENT_ID,
      target_ip: targets.join(", "),
      findings,
    }),
  });

  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(json.error || "Ingest failed");
  }

  console.log("[ok] Scan uploaded", json.scanId, "raw findings:", json.rawFindingCount);
}

main().catch((error) => {
  console.error("[err]", error.message || error);
  process.exit(1);
});
`;
}

export async function GET(request) {
  const script = buildAgentScript(request.nextUrl.origin);

  return new NextResponse(script, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Content-Disposition": 'attachment; filename="terminscan-agent.js"',
      "Cache-Control": "no-store",
    },
  });
}
