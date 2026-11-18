/**
 * Cardio-EWS Orchestrated Dashboard E2E Test Runner
 * Boots API (4000) and Next.js (3000), runs Playwright audit, captures evidence, shuts down.
 */

import { spawn } from 'child_process';
import * as http from 'http';
import * as path from 'path';

function checkUrl(url, timeoutMs = 2000) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForServer(url, name, maxRetries = 30) {
  console.log(`[Runner] Waiting for ${name} at ${url}...`);
  for (let i = 0; i < maxRetries; i++) {
    const isUp = await checkUrl(url);
    if (isUp) {
      console.log(`[Runner] ${name} is ONLINE and healthy!`);
      return true;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Timeout waiting for ${name} at ${url}`);
}

async function main() {
  console.log('[Runner] Launching Fastify API service on port 4000...');
  const apiProc = spawn('node', ['apps/api/dist/index.js'], {
    stdio: 'inherit',
    env: { ...process.env, API_PORT: '4000', NODE_ENV: 'test' },
  });

  console.log('[Runner] Launching Next.js Dashboard service on port 3000...');
  const nextBin = path.resolve('node_modules/next/dist/bin/next');
  const dashProc = spawn('node', [nextBin, 'start', '-p', '3000'], {
    cwd: path.resolve('apps/dashboard'),
    stdio: 'inherit',
    env: { ...process.env, PORT: '3000' },
  });

  try {
    await waitForServer('http://localhost:4000/system/health', 'Fastify Backend API', 25);
    await waitForServer('http://localhost:3000', 'Next.js Dashboard', 35);

    console.log('[Runner] Both services ready. Executing Playwright Audit Suite...');
    const testProc = spawn('node', ['tests/e2e/dashboard_audit.mjs'], {
      stdio: 'inherit',
    });

    await new Promise((resolve, reject) => {
      testProc.on('exit', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Test exited with code ${code}`));
      });
    });
  } catch (err) {
    console.error('[Runner] Error during test run:', err);
    process.exitCode = 1;
  } finally {
    console.log('[Runner] Gracefully shutting down services...');
    apiProc.kill();
    dashProc.kill();
  }
}

main().catch(console.error);
