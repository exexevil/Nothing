import express from 'express';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = process.cwd();
const CPP_DIR = path.join(ROOT_DIR, 'cpp');
const XEDO_BIN = path.join(CPP_DIR, 'build', 'xedo');
const XEDO_TESTS_BIN = path.join(CPP_DIR, 'build', 'xedo_tests');

let buildPromise: Promise<void> | null = null;

async function ensureCppBuilt(): Promise<void> {
  if (fsSync.existsSync(XEDO_BIN) && fsSync.existsSync(XEDO_TESTS_BIN)) {
    return;
  }
  if (!buildPromise) {
    buildPromise = execFileAsync('make', ['-C', CPP_DIR, 'all'], { timeout: 30000 })
      .then(() => undefined)
      .finally(() => {
        buildPromise = null;
      });
  }
  await buildPromise;
}

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // C++20 Native Audio Core API routes
  app.get('/api/cpp/status', async (_req, res) => {
    try {
      await ensureCppBuilt();
      const { stdout } = await execFileAsync(XEDO_BIN, ['--status'], { timeout: 5000 });
      res.json({ available: true, ...JSON.parse(stdout) });
    } catch (err) {
      res.status(503).json({
        available: false,
        error: err instanceof Error ? err.message : 'C++20 engine unavailable',
      });
    }
  });

  app.post('/api/cpp/test', async (_req, res) => {
    try {
      await ensureCppBuilt();
      await execFileAsync(XEDO_TESTS_BIN, [], { timeout: 10000 });
      const { stdout } = await execFileAsync(XEDO_BIN, ['--test'], { timeout: 10000 });
      res.json({ available: true, ...JSON.parse(stdout) });
    } catch (err) {
      res.status(500).json({
        available: false,
        passed: false,
        error: err instanceof Error ? err.message : 'C++20 test execution failed',
      });
    }
  });

  app.post('/api/cpp/render-wav', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const pureAudio = Boolean(body.pureAudioMode);
    const rawBands = Array.isArray(body.bands) ? body.bands.slice(0, 10) : [];
    const bands: number[] = [];
    for (let i = 0; i < 10; i++) {
      bands.push(clampNumber(rawBands[i], -12, 12, 0));
    }
    const bassBoost = clampNumber(body.bassBoost, 0, 12, 0);
    const trebleBoost = clampNumber(body.trebleBoost, -6, 12, 0);
    const reverbMix = clampNumber(body.reverbMix, 0, 0.5, 0);
    const stereoWidth = clampNumber(body.stereoWidth, 0, 1, 0.5);
    const freqHz = clampNumber(body.freqHz, 55, 880, 220);
    const durationSec = clampNumber(body.durationSec, 0.5, 5, 2.2);

    const tmpWav = path.join(
      os.tmpdir(),
      `xedo_cpp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.wav`
    );

    try {
      await ensureCppBuilt();
      const args = [
        '--render-wav',
        tmpWav,
        `--pure=${pureAudio ? '1' : '0'}`,
        `--bands=${bands.join(',')}`,
        `--bass=${bassBoost}`,
        `--treble=${trebleBoost}`,
        `--reverb=${reverbMix}`,
        `--width=${stereoWidth}`,
        `--freq=${freqHz}`,
        `--dur=${durationSec}`,
      ];
      const { stdout } = await execFileAsync(XEDO_BIN, args, { timeout: 15000 });
      const wavBuffer = await fs.readFile(tmpWav);
      const metrics = JSON.parse(stdout);
      res.json({
        available: true,
        metrics,
        wavBase64: wavBuffer.toString('base64'),
        byteLength: wavBuffer.byteLength,
      });
    } catch (err) {
      res.status(500).json({
        available: false,
        error: err instanceof Error ? err.message : 'C++20 WAV render failed',
      });
    } finally {
      fs.unlink(tmpWav).catch(() => undefined);
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`XE DO server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start XE DO server:', err);
  process.exit(1);
});
