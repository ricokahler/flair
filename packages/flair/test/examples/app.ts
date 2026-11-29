// An example app driven from a test: its build, a server, and headless
// Chromium. CHROMIUM is the browser's path (default /usr/bin/chromium).

import { spawn, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';
import { expect } from 'vitest';

export const examples = join(import.meta.dirname, '../../../../examples');

const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1', NO_COLOR: '1' };

export type App = {
  name: string;
  dir: string;
  /** Runs one of the app's own binaries to completion and returns its output. */
  run(
    command: string,
    args: string[],
  ): { status: number | null; output: string };
};

export const app = (name: string): App => {
  const dir = join(examples, name);
  return {
    name,
    dir,
    run(command, args) {
      const result = spawnSync(join(dir, 'node_modules/.bin', command), args, {
        cwd: dir,
        encoding: 'utf8',
        env,
      });
      return { status: result.status, output: result.stdout + result.stderr };
    },
  };
};

const freePort = () =>
  new Promise<number>((resolve) => {
    const server = createServer().listen(0, () => {
      const { port } = server.address() as AddressInfo;
      server.close(() => resolve(port));
    });
  });

export type Server = { url: string; output(): string; stop(): void };

/** Starts a server, waits until it answers, and returns its URL. */
export const serve = async (
  app: App,
  command: string,
  args: (port: number) => string[],
): Promise<Server> => {
  const port = await freePort();
  // Detached, so that stop() ends the server's own child processes too.
  const child = spawn(join(app.dir, 'node_modules/.bin', command), args(port), {
    cwd: app.dir,
    env,
    detached: true,
  });
  let output = '';
  child.stdout.on('data', (data) => (output += data));
  child.stderr.on('data', (data) => (output += data));
  const server = {
    url: `http://localhost:${port}/`,
    output: () => output,
    stop: () => child.exitCode === null && process.kill(-child.pid!),
  };
  for (const deadline = Date.now() + 60_000; Date.now() < deadline;) {
    if (child.exitCode !== null) break;
    const answered = await fetch(server.url).then(
      (r) => r.ok,
      () => false,
    );
    if (answered) return server;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  server.stop();
  throw new Error(`${app.name}: the server did not start.\n${output}`);
};

export const launch = () =>
  puppeteer.launch({
    executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium',
    args: ['--no-sandbox'],
  });

/** Every file under `dir` whose name ends with `extension`. */
export const files = (dir: string, extension: string) =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith(extension))
    .map((file) => join(dir, file));

/**
 * What a compiled app must ship: block text only in CSS, and in JavaScript
 * only flair/static, never the runtime that injects a <style> element.
 */
export const expectCompiled = (js: string[]) => {
  expect(js.length).toBeGreaterThan(0);
  const code = js.map((file) => readFileSync(file, 'utf8'));
  // `width: var(--progress)` is the text of the progress bar's block.
  expect(code.filter((text) => text.includes('var(--progress)'))).toEqual([]);
  expect(code.filter((text) => text.includes('data-flair'))).toEqual([]);
};
