const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("terminscanDesktop", {
  loadSettings: () => ipcRenderer.invoke("settings:load"),
  saveSettings: (settings) => ipcRenderer.invoke("settings:save", settings),
  runScan: (settings) => ipcRenderer.invoke("scan:run", settings),
  openDashboard: (url) => ipcRenderer.invoke("dashboard:open", url),
  onScanLog: (callback) => {
    const handler = (_event, line) => callback(line);
    ipcRenderer.on("scan:log", handler);
    return () => ipcRenderer.removeListener("scan:log", handler);
  },
});
