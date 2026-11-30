// The Windows wrap of live/. No second game tree.
//
// live/ is served on the privileged ww:// scheme, never file://. Chromium's
// fetch() refuses file://, and the word list and the wasm jobs arrive by
// fetch. Under loadFile they would silently fall back to the twins.
//
// This game saves. The best score and the deed list live in localStorage.
// The same two keys are also written under userData/saves, and the page
// merges them back before the first HUD. The portable exe writes nothing
// beside itself.
const { app, BrowserWindow, Menu, ipcMain, protocol, session } = require("electron");
const fs = require("fs");
const path = require("path");
const smoke = process.argv.includes('--ww-smoke');
if (smoke) {
  const profile=process.env.WW_SMOKE_PROFILE || fs.mkdtempSync(path.join(app.getPath('temp'), 'ww-desktop-smoke-'));
  fs.mkdirSync(profile,{recursive:true});
  app.setPath('userData',profile);
  app.commandLine.appendSwitch('mute-audio');
  app.commandLine.appendSwitch('disable-audio-output');
}

const LIVE = path.join(__dirname, "..", "live");
const SCHEME = "ww";
const ORIGIN = `${SCHEME}://app`;
const SAVE_DIR = path.join(app.getPath("userData"), "saves");

app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const w = BrowserWindow.getAllWindows()[0];
    if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
  });
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".wasm": "application/wasm",
  ".wav": "audio/wav",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
};

function resolveLive(pathname) {
  const requested = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const filePath = path.normalize(path.join(LIVE, requested));
  const rel = path.relative(LIVE, filePath);
  if (rel.startsWith("..") || path.isAbsolute(rel)) return null;
  return filePath;
}

function handleScheme(request) {
  let url;
  try { url = new URL(request.url); } catch { return new Response("", { status: 400 }); }
  if (url.host !== "app") return new Response("", { status: 403 });
  const filePath = resolveLive(decodeURIComponent(url.pathname || "/"));
  if (!filePath) return new Response("", { status: 403 });
  try {
    const stat = fs.statSync(filePath);
    const resolved = stat.isDirectory() ? path.join(filePath, "index.html") : filePath;
    const body = fs.readFileSync(resolved);
    const type = MIME[path.extname(resolved).toLowerCase()] || "application/octet-stream";
    return new Response(body, { status: 200, headers: { "Content-Type": type } });
  } catch {
    return new Response("", { status: 404 });
  }
}

function ensureSaves() {
  fs.mkdirSync(SAVE_DIR, { recursive: true });
}

function safeName(name) {
  return String(name).replace(/[^a-z0-9._-]/gi, "_");
}

function atomicWrite(filePath, json) {
  ensureSaves();
  const tmp = filePath + ".tmp";
  const bak = filePath + ".bak";
  const fd = fs.openSync(tmp, "w");
  try {
    fs.writeSync(fd, json, "utf8");
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  if (fs.existsSync(filePath)) {
    try { fs.rmSync(bak, { force: true }); } catch { /* keep going */ }
    try { fs.renameSync(filePath, bak); } catch { /* keep going */ }
  }
  fs.renameSync(tmp, filePath);
}

function readWithBackup(filePath) {
  const tryRead = (p) => {
    try { return fs.readFileSync(p, "utf8"); } catch { return null; }
  };
  const main = tryRead(filePath);
  if (main != null) return main;
  return tryRead(filePath + ".bak");
}

ipcMain.handle("ww-save", (_e, name, json) => {
  const filePath = path.join(SAVE_DIR, safeName(name));
  atomicWrite(filePath, String(json ?? ""));
  return { ok: true };
});

ipcMain.handle("ww-load", (_e, name) => readWithBackup(path.join(SAVE_DIR, safeName(name))));
ipcMain.handle('ww-reserve-opening',async()=>{
  const {reserveStoredOpening}=await import('../live/openings.js');
  const adapter={
    getItem:key=>readWithBackup(path.join(SAVE_DIR,safeName(key))),
    setItem:(key,value)=>atomicWrite(path.join(SAVE_DIR,safeName(key)),value),
  };
  return reserveStoredOpening(adapter,()=>require('crypto').randomBytes(64).toString('hex'));
});

function createWindow() {
  const ses = session.fromPartition("persist:wording-well");
  ses.protocol.handle(SCHEME, handleScheme);
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 400,
    minHeight: 600,
    backgroundColor: "#1a1218",
    autoHideMenuBar: true,
    show: false,
    title: "Wording Well",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      session: ses,
      backgroundThrottling: false,
    },
  });
  Menu.setApplicationMenu(null);
  win.once("ready-to-show", () => { if (!smoke) win.show(); });
  if (smoke) win.webContents.setAudioMuted(true);
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (ev, url) => {
    if (!String(url).startsWith(ORIGIN)) ev.preventDefault();
  });
  win.webContents.on("before-input-event", (_e, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F11") win.setFullScreen(!win.isFullScreen());
    if (input.key === "F12" && !app.isPackaged) win.webContents.toggleDevTools();
  });
  win.loadURL(`${ORIGIN}/` + (smoke ? '?probe=1' : ''));
  if (smoke) {
    let ended = false;
    const finish = data => {
      if (ended) return;
      ended = true;
      if (process.env.WW_SMOKE_REPORT) fs.writeFileSync(process.env.WW_SMOKE_REPORT, JSON.stringify(data, null, 2));
      app.exit(data.failed.length ? 1 : 0);
    };
    const deadline = Date.now() + 45000;
    const probe = async () => {
      try {
        if (Date.now() > deadline) return finish({ failed: ['desktop boot deadline'] });
        if (!await win.webContents.executeJavaScript('!!window.__WW')) return setTimeout(probe, 200);
        const data = await win.webContents.executeJavaScript(`(async()=>{
          const api=window.__WW, failed=api.runSelfCheck();
          if(Object.values(api.pg.loaded).some(status=>status!=='ok'))failed.push('packaged native job failed');
          document.getElementById('play').click();
          if (!document.getElementById('deck').classList.contains('hidden')) failed.push('play did not enter');
          if (!api.game.dict.has('CAT') || api.game.dict.has('CPU')) failed.push('packaged word policy');
          const version=(await import('./version.js')).VERSION;
          const g=api.game, floor=g.floor.flatMap((row,z)=>row.flatMap((cell,x)=>cell?[[x,z,cell.letter,cell.rime,!!cell.plug]]:[]));
          return {version,failed,wasm:api.pg.loaded,words:g.dict.size,opening:{ordinal:g.openingOrdinal,floor,board:[...g.board.cells].sort(),topics:g.topicOrder}};
        })()`);
        if (!app.isPackaged) data.failed.push('not the packaged executable');
        finish(data);
      } catch (e) { finish({ failed: [String(e)] }); }
    };
    win.webContents.once('did-finish-load', probe);
    setTimeout(() => finish({ failed: ['desktop process deadline'] }), 50000);
  }
}

app.whenReady().then(createWindow);
app.on("window-all-closed", () => app.quit());
