import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {spawn, spawnSync, ChildProcess} from 'child_process';
import {defineConfig, Plugin} from 'vite';

function isPythonBackendAvailable(): boolean {
  try {
    const check = spawnSync('python3', ['-c', 'import uvicorn, fastapi'], {
      stdio: 'ignore',
      timeout: 3000,
    });
    return check.status === 0;
  } catch {
    return false;
  }
}

function pythonBackendPlugin(): Plugin {
  let pyProc: ChildProcess | null = null;

  return {
    name: 'python-backend',
    configureServer(server) {
      const startPythonServer = () => {
        if (pyProc) return;
        if (!isPythonBackendAvailable()) {
          return;
        }
        console.log('[AGROECOSYSTEM] Spawning Python FastAPI backend on port 8000...');
        pyProc = spawn('python3', ['-m', 'uvicorn', 'backend.main:app', '--host', '127.0.0.1', '--port', '8000'], {
          stdio: 'inherit',
          detached: false,
        });

        pyProc.on('error', (err) => {
          console.error('[AGROECOSYSTEM] Failed to start Python backend:', err);
        });

        pyProc.on('exit', (code, signal) => {
          console.log(`[AGROECOSYSTEM] Python backend exited with code ${code} / signal ${signal}`);
          pyProc = null;
        });
      };

      startPythonServer();

      server.httpServer?.on('close', () => {
        if (pyProc) {
          console.log('[AGROECOSYSTEM] Terminating Python backend...');
          pyProc.kill();
          pyProc = null;
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), pythonBackendPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
      },
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
