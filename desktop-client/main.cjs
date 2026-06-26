const path = require("node:path");
const fs = require("node:fs");
const { app, BrowserWindow, ipcMain, shell } = require("electron");
const { scanAndUpload } = require("./scanner.cjs");

const CONFIG_NAME = "terminscan-desktop.json";

function getConfigPath() {
  return path.join(app.getPath("userData"), CONFIG_NAME);
}

function readConfig() {
  try {
    const file = fs.readFileSync(getConfigPath(), "utf8");
    const parsed = JSON.parse(file);
    return {
      endpoint: parsed.endpoint || "",
      agentKey: parsed.agentKey || "",
      agentId: parsed.agentId || "",
      target: parsed.target || "",
    };
  } catch {
    return {
      endpoint: "",
      agentKey: "",
      agentId: "",
      target: "",
    };
  }
}

function writeConfig(nextConfig) {
  const current = readConfig();
  const merged = {
    ...current,
    ...nextConfig,
  };
  fs.mkdirSync(path.dirname(getConfigPath()), { recursive: true });
  fs.writeFileSync(getConfigPath(), JSON.stringify(merged, null, 2), "utf8");
  return merged;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1240,
    height: 860,
    minWidth: 1080,
    minHeight: 740,
    backgroundColor: "#050505",
    title: "TerminScan Desktop",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.loadFile(path.join(__dirname, "index.html"));
}

app.whenReady().then(() => {
  ipcMain.handle("settings:load", async () => readConfig());
  ipcMain.handle("settings:save", async (_event, config) => writeConfig(config || {}));
  ipcMain.handle("dashboard:open", async (_event, url) => {
    if (url) {
      await shell.openExternal(url);
    }
    return true;
  });
  ipcMain.handle("scan:run", async (event, settings) => {
    const log = (line) => {
      event.sender.send("scan:log", line);
    };
    return scanAndUpload(settings || {}, log);
  });

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
