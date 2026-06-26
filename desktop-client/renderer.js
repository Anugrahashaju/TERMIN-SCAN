const endpointInput = document.getElementById("endpoint");
const agentKeyInput = document.getElementById("agentKey");
const agentIdInput = document.getElementById("agentId");
const targetInput = document.getElementById("target");
const saveButton = document.getElementById("saveButton");
const dashboardButton = document.getElementById("dashboardButton");
const scanButton = document.getElementById("scanButton");
const statusPill = document.getElementById("statusPill");
const resultMeta = document.getElementById("resultMeta");
const terminal = document.getElementById("terminal");

function appendLine(text, variant = "") {
  const line = document.createElement("div");
  line.className = `terminal-line ${variant}`.trim();
  line.textContent = text;
  terminal.appendChild(line);
  terminal.scrollTop = terminal.scrollHeight;
}

function setStatus(label, variant = "") {
  statusPill.textContent = label;
  statusPill.className = `status-pill ${variant}`.trim();
}

function collectSettings() {
  return {
    endpoint: endpointInput.value.trim(),
    agentKey: agentKeyInput.value.trim(),
    agentId: agentIdInput.value.trim(),
    target: targetInput.value.trim(),
  };
}

async function loadSettings() {
  const settings = await window.terminscanDesktop.loadSettings();
  endpointInput.value = settings.endpoint || "";
  agentKeyInput.value = settings.agentKey || "";
  agentIdInput.value = settings.agentId || "";
  targetInput.value = settings.target || "";
}

async function saveSettings() {
  const saved = await window.terminscanDesktop.saveSettings(collectSettings());
  endpointInput.value = saved.endpoint || "";
  agentKeyInput.value = saved.agentKey || "";
  agentIdInput.value = saved.agentId || "";
  targetInput.value = saved.target || "";
  appendLine("[ok] Settings saved locally.", "ok");
}

saveButton.addEventListener("click", async () => {
  try {
    await saveSettings();
  } catch (error) {
    appendLine(`[err] ${error.message || error}`, "err");
  }
});

dashboardButton.addEventListener("click", async () => {
  const endpoint = endpointInput.value.trim();
  const origin = endpoint ? new URL(endpoint).origin : "";
  if (!origin) {
    appendLine("[err] Add the hosted ingest endpoint first.", "err");
    return;
  }
  await window.terminscanDesktop.openDashboard(origin);
});

scanButton.addEventListener("click", async () => {
  terminal.innerHTML = "";
  resultMeta.textContent = "Preparing local scan";
  setStatus("Scanning", "busy");

  try {
    await saveSettings();
    const result = await window.terminscanDesktop.runScan(collectSettings());
    resultMeta.textContent = `Uploaded scan ${result.scanId} | raw findings ${result.rawFindingCount}`;
    setStatus("Completed");
    appendLine(`[ok] Uploaded ${result.rawFindingCount} local findings to the hosted dashboard.`, "ok");
  } catch (error) {
    resultMeta.textContent = "Scan failed";
    setStatus("Error", "error");
    appendLine(`[err] ${error.message || error}`, "err");
  }
});

window.terminscanDesktop.onScanLog((line) => {
  appendLine(line, line.startsWith("[ok]") ? "ok" : line.startsWith("[err]") ? "err" : "");
});

loadSettings()
  .then(() => appendLine("[*] Desktop client ready. Add your endpoint and agent key to begin."))
  .catch((error) => appendLine(`[err] ${error.message || error}`, "err"));
