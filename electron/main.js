import { app, BrowserWindow } from 'electron'
import { spawn, exec } from 'child_process'
import path from 'path'
import http from 'http'

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 5000;
const DEMO_MODE = process.env.DEMO_MODE ?? 'true';
const NODE_ENV = process.env.NODE_ENV ?? 'production';
let backend = null;

function startBackend() {
  const env = { ...process.env, PORT: String(PORT), DEMO_MODE, NODE_ENV };
  if (NODE_ENV === 'development') {
    const tsxBin = path.join(process.cwd(), 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');
    const serverTs = path.join(process.cwd(), 'server', 'index.ts');
    try {
      backend = spawn(tsxBin, [serverTs], { env, stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' });
    } catch (err) {
      console.error('Avvio backend TSX fallito, fallback a dist:', err?.message || err);
      const distJs = path.join(process.cwd(), 'dist', 'index.js');
      backend = spawn(process.execPath, [distJs], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    }
  } else {
    const distJs = path.join(process.cwd(), 'dist', 'index.js');
    backend = spawn(process.execPath, [distJs], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  }
  if (backend) {
    backend.stdout.on('data', d => console.log(String(d).trim()));
    backend.stderr.on('data', d => console.error(String(d).trim()));
    backend.on('error', (e) => console.error('Errore processo backend:', e?.message || e));
    backend.on('exit', (code) => console.log('Backend terminato con codice:', code));
  }
}

function waitForServer(timeoutMs = 25000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get({ host: 'localhost', port: PORT, path: '/' }, res => {
        res.resume();
        resolve(true);
      });
      req.on('error', err => {
        if (Date.now() - start > timeoutMs) reject(err);
        else setTimeout(check, 500);
      });
    };
    check();
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: { nodeIntegration: false, contextIsolation: true }
  });
  win.loadURL(`http://localhost:${PORT}/`);
}

async function getPidsOnPort(port) {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      exec(`netstat -ano -p tcp | findstr LISTENING | findstr :${port}`, { shell: true }, (err, stdout) => {
        if (err || !stdout) return resolve([])
        const pids = stdout
          .split(/\r?\n/)
          .filter(line => line.includes(':') && line.includes('LISTENING'))
          .map(line => {
            const m = line.match(/(\d+)\s*$/)
            return m ? Number(m[1]) : null
          })
          .filter(Boolean)
        resolve([...new Set(pids)])
      })
    } else {
      exec(`lsof -i :${port} -sTCP:LISTEN -t`, (err, stdout) => {
        if (err || !stdout) return resolve([])
        const pids = stdout.split(/\r?\n/).map(s => Number(s.trim())).filter(Boolean)
        resolve([...new Set(pids)])
      })
    }
  })
}

async function killPid(pid) {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      exec(`taskkill /PID ${pid} /F`, { shell: true }, () => resolve(true))
    } else {
      exec(`kill -9 ${pid}`, () => resolve(true))
    }
  })
}

async function ensurePortFree(port) {
  const pids = await getPidsOnPort(port)
  if (pids.length === 0) return
  console.warn(`Porta ${port} occupata da PID: ${pids.join(', ')}. Provo a liberarla...`)
  for (const pid of pids) {
    try { await killPid(pid) } catch {}
  }
}

app.on('ready', async () => {
  try { await ensurePortFree(PORT) } catch (e) { console.warn('Impossibile liberare la porta:', e?.message || e) }
  startBackend();
  try {
    await waitForServer(25000);
  } catch (e) {
    console.error('Backend non raggiungibile:', e?.message || e);
  }
  createWindow();

  // Auto-updates (se configurati in electron-builder)
  try {
    const { createRequire } = await import('node:module');
    const require = createRequire(import.meta.url);
    const { autoUpdater } = require('electron-updater');
    autoUpdater.checkForUpdatesAndNotify();
  } catch (e) {
    console.warn('Aggiornamenti automatici disabilitati o non configurati:', e?.message || e);
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (backend) backend.kill();
});