import net from "node:net";
import os from "node:os";
import { execSync } from "node:child_process";

const PORT_MIN = 1;
const PORT_MAX = 1024;
const CONNECT_MS = 450;
const BANNER_MS = 1200;

function parseIPv4(ip) {
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip || "")) return null;
  const parts = ip.split(".").map(Number);
  if (parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) {
    return null;
  }
  return parts;
}

function isPrivateIPv4(ip) {
  const p = parseIPv4(ip);
  if (!p) return false;
  const [a, b] = p;
  if (a === 127) return true;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

function inSame24Subnet(ipA, ipB) {
  const a = parseIPv4(ipA);
  const b = parseIPv4(ipB);
  if (!a || !b) return false;
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

export function getLocalIPv4Addresses() {
  const nets = os.networkInterfaces();
  const out = [];
  for (const key of Object.keys(nets)) {
    for (const n of nets[key] || []) {
      if (n.family === "IPv4" && !n.internal) out.push(n.address);
    }
  }
  return [...new Set(out)];
}

export function getDefaultGateway() {
  try {
    if (process.platform === "win32") {
      const cmd =
        "(Get-NetRoute -DestinationPrefix '0.0.0.0/0' | Sort-Object RouteMetric | Select-Object -First 1).NextHop";
      const raw = execSync(`powershell -NoProfile -Command "${cmd}"`, {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        timeout: 5000,
      }).trim();
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(raw)) return raw;
    } else {
      const raw = execSync('sh -c "ip route show default 2>/dev/null | head -1"', {
        encoding: "utf8",
        timeout: 5000,
      });
      let match = raw.match(/default via (\d+\.\d+\.\d+\.\d+)/);
      if (match) return match[1];
      match = raw.match(/default\s+(\d+\.\d+\.\d+\.\d+)/);
      if (match) return match[1];
    }
  } catch {
    // Ignore gateway lookup failures and continue with interface-only discovery.
  }
  return null;
}

export function getAllowedTargetSet() {
  const targets = new Set(["127.0.0.1"]);
  for (const ip of getLocalIPv4Addresses()) {
    if (isPrivateIPv4(ip)) targets.add(ip);
  }
  const gateway = getDefaultGateway();
  if (gateway && isPrivateIPv4(gateway)) targets.add(gateway);
  return targets;
}

export function validateRequestedTarget(target) {
  const requested = (target || "").trim();

  if (!requested) {
    return {
      ok: true,
      targets: [...getAllowedTargetSet()],
      message: null,
    };
  }

  if (!parseIPv4(requested)) {
    return {
      ok: false,
      targets: [],
      message: "Access Denied: provide a valid IPv4 address.",
    };
  }

  if (!isPrivateIPv4(requested)) {
    return {
      ok: false,
      targets: [],
      message:
        "Access Denied: TerminScan only scans 127.0.0.1 and private LAN targets you control.",
    };
  }

  const allowed = getAllowedTargetSet();
  if (allowed.has(requested)) {
    return {
      ok: true,
      targets: [requested],
      message: null,
    };
  }

  const privateLocalIps = getLocalIPv4Addresses().filter((ip) => isPrivateIPv4(ip));
  const sameSubnet = privateLocalIps.some((ip) => inSame24Subnet(ip, requested));

  if (!sameSubnet) {
    return {
      ok: false,
      targets: [],
      message: "Access Denied: target is outside your detected local private subnet.",
    };
  }

  return {
    ok: true,
    targets: [requested],
    message: null,
  };
}

export function resolveScanTargets(requestedTarget) {
  return validateRequestedTarget(requestedTarget).targets;
}

const WELL_KNOWN = {
  21: "ftp",
  22: "ssh",
  23: "telnet",
  25: "smtp",
  53: "dns",
  80: "http",
  110: "pop3",
  135: "rpc",
  139: "netbios",
  143: "imap",
  443: "https",
  445: "smb",
  993: "imaps",
  995: "pop3s",
  1433: "mssql",
  3306: "mysql",
  3389: "rdp",
  5432: "postgresql",
  5900: "vnc",
  8080: "http-alt",
};

export function guessService(port) {
  return WELL_KNOWN[port] || "tcp";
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
        } catch {
          // Ignore teardown errors after banner attempts.
        }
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

    const httpish = port === 80 || port === 8080 || port === 8000 || port === 8888;
    if (httpish) {
      setTimeout(() => {
        try {
          socket.write("GET / HTTP/1.0\r\nHost: localhost\r\n\r\n");
        } catch {
          done(buf.trim() || null);
        }
      }, 40);
    }
  });
}

export function probePort(host, port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;

    const finish = (payload) => {
      if (settled) return;
      settled = true;
      clearTimeout(connectTimer);
      try {
        socket.destroy();
      } catch {
        // Ignore socket cleanup errors.
      }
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

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

export async function scanHost(host, options = {}) {
  const concurrency = options.concurrency ?? 80;
  const ports = [];
  for (let port = PORT_MIN; port <= PORT_MAX; port += 1) ports.push(port);

  const results = await mapPool(ports, concurrency, async (port) => {
    const result = await probePort(host, port);
    if (!result.open) return null;
    const service = guessService(port);
    const version = result.banner ? result.banner.replace(/\s+/g, " ").trim() : "";
    return {
      host,
      port,
      service,
      banner: result.banner || "",
      version: version.slice(0, 256),
    };
  });

  return results.filter(Boolean);
}

export async function runLocalScan(options = {}) {
  const target = typeof options === "string" ? options : options.target;
  const onProgress = typeof options === "function" ? options : options.onProgress;
  const validation = validateRequestedTarget(target);

  if (!validation.ok) {
    const deniedLines = [validation.message];
    if (typeof onProgress === "function") onProgress(validation.message);
    return {
      ok: false,
      targets: [],
      findings: [],
      lines: deniedLines,
      error: validation.message,
    };
  }

  const targets = validation.targets;
  const lines = [];
  const aggregated = [];

  lines.push(`[*] Detected targets (restricted to local & private): ${targets.join(", ")}`);

  for (const host of targets) {
    lines.push(`[*] Scanning ${host} ports ${PORT_MIN}-${PORT_MAX}...`);
    if (typeof onProgress === "function") onProgress(lines[lines.length - 1]);

    const open = await scanHost(host);
    for (const row of open) {
      aggregated.push(row);
      const msg = `[+] OPEN ${row.host}:${row.port} ${row.service}${row.version ? ` - ${row.version.slice(0, 120)}` : ""}`;
      lines.push(msg);
      if (typeof onProgress === "function") onProgress(msg);
    }

    if (open.length === 0) {
      const msg = `[.] No open ports in range on ${host}`;
      lines.push(msg);
      if (typeof onProgress === "function") onProgress(msg);
    }
  }

  return { ok: true, targets, findings: aggregated, lines, error: null };
}
