import crypto from "node:crypto";

const AGENT_KEY_PREFIX = "tsa_";

export function generateAgentKey() {
  return `${AGENT_KEY_PREFIX}${crypto.randomBytes(24).toString("hex")}`;
}

export function hashAgentKey(value) {
  return crypto.createHash("sha256").update(String(value || "")).digest("hex");
}

export function maskAgentKey(value) {
  const text = String(value || "");
  if (text.length <= 12) return text;
  return `${text.slice(0, 8)}...${text.slice(-4)}`;
}

export function randomAgentId() {
  return `agent-${crypto.randomBytes(8).toString("hex")}`;
}

export function sanitizeText(value, maxLength = 255) {
  return String(value || "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function sanitizeOptionalText(value, maxLength = 255) {
  const text = sanitizeText(value, maxLength);
  return text || null;
}

export function sanitizeAgentId(value) {
  const text = sanitizeText(value, 64);
  if (!text) return null;
  return /^[a-zA-Z0-9._:-]+$/.test(text) ? text : null;
}

export function sanitizeIpv4(value) {
  const text = sanitizeText(value, 64);
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(text) ? text : null;
}

export function parseIpv4(value) {
  const text = sanitizeIpv4(value);
  if (!text) return null;
  const parts = text.split(".").map(Number);
  if (parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) {
    return null;
  }
  return parts;
}

export function isPrivateIpv4(value) {
  const parts = parseIpv4(value);
  if (!parts) return false;
  const [a, b] = parts;
  if (a === 127) return true;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

export function sanitizePrivateTargetList(value) {
  const parts = String(value || "")
    .split(",")
    .map((item) => sanitizeIpv4(item))
    .filter(Boolean);

  if (!parts.length) return [];
  return parts.filter((ip) => isPrivateIpv4(ip));
}

export function sanitizePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return port;
}

export function sanitizeScore(value) {
  const score = Number(value);
  if (!Number.isFinite(score) || score < 0) return 0;
  return Number(score.toFixed(1));
}
