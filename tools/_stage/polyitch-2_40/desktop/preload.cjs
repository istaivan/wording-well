const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("dpsDesktop", {
  save: (name, json) => ipcRenderer.invoke("ww-save", name, json),
  load: (name) => ipcRenderer.invoke("ww-load", name),
  reserveOpening: () => ipcRenderer.invoke('ww-reserve-opening'),
});
