import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { EventEmitter } from 'node:events';
import { PassThrough, Writable } from 'node:stream';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);
const flush = () => new Promise(resolve => setImmediate(resolve));
const shot = () => [
  { type: 'text', text: JSON.stringify({ width: 1, height: 1, input_revision: 8, captured_at: Date.now() }) },
  { type: 'image', mimeType: 'image/png', data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=' }
];
async function fixture(t) {
  const packageDirectory = resolve(process.env.RDP_TEST_PACKAGE ?? 'dist');
  const source = await readFile(join(packageDirectory, 'backend.cjs'), 'utf8');
  const directory = await mkdtemp(join(tmpdir(), 'rdp-input-observation-'));
  const commands = [], children = [];
  const spawn = () => {
    const child = new EventEmitter();
    child.stdout = new PassThrough(); child.stderr = new PassThrough();
    child.emitResult = value => child.stdout.write(JSON.stringify(value) + '\n');
    child.stdin = new Writable({ write(chunk, _encoding, callback) {
      const value = JSON.parse(chunk.toString());
      if (value.method) commands.push({ ...value, child });
      else { child.emitResult({ status: 'ready', port: 1234 }); child.emitResult({ status: 'connected' }); }
      callback();
    } });
    child.stdin.on('finish', () => child.emit('close', 0));
    child.kill = () => { throw new Error('Observation must not kill the helper'); };
    children.push(child);
    return child;
  };
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const module = { exports: {} };
  runInNewContext(source, { module, exports: module.exports, process, Buffer, console, Date, AbortController, AbortSignal, setTimeout, clearTimeout,
    require: name => name === 'node:child_process' ? { spawn } : require(name) });
  const backend = module.exports;
  const host = { onViewsChanged: () => () => {}, getViews: async () => [] };
  await backend.activate({ pluginId: 'rdp', packageDirectory, dataDirectory: directory, tempDirectory: join(directory, 'tmp'), host });
  t.after(async () => { await backend.deactivate(); t.mock.timers.reset(); await rm(directory, { recursive: true, force: true }); });
  const connect = () => backend.call('create', { owner: 'test', host: 'test.invalid', username: 'test', password: '' }, { caller: null, views: [] });
  await connect();
  const controller = new AbortController();
  const context = { host, signal: controller.signal, deadline: Date.now() + 300000 };
  const input = (args = {}, ctx = context) => backend.tools.input({ profile_id: 'test', actions: [{ type: 'move', x: 1, y: 2 }], ...args }, ctx);
  const reply = (command, result, error) => command.child.emitResult({ request: command.request, result, error });
  return { backend, commands, children, controller, context, input, reply, connect };
}

for (const delay of [undefined, 1200]) test(`input captures after its receipt and ${delay ?? 'default 500'} ms`, async t => {
  const f = await fixture(t);
  const pending = f.input(delay === undefined ? {} : { screenshot_delay_ms: delay });
  const wait = delay ?? 500;
  assert.equal(f.commands[0].deadline_ms, f.context.deadline - wait);
  t.mock.timers.tick(2000); await flush();
  assert.equal(f.commands.length, 1, 'Delay begins after the actual receipt, not dispatch');
  f.reply(f.commands[0], { accepted: true, epoch: 3, input_revision: 7 }); await flush();
  t.mock.timers.tick(wait - 1); await flush();
  assert.equal(f.commands.length, 1);
  t.mock.timers.tick(1); await flush();
  assert.equal(f.commands[1].method, 'screenshot');
  assert.equal(f.commands[1].includeCursor, true);
  const content = shot(); f.reply(f.commands[1], content);
  const result = await pending;
  const info = JSON.parse(result[0].text);
  assert.equal(info.accepted, true);
  assert.equal(info.input_revision, 7, 'Input receipt must remain separate from later screenshot observations');
  assert.equal(info.screenshot.input_revision, 8);
  assert.equal(result[1].data, content[1].data);
});

test('zero disables capture and malformed screenshot delays dispatch no input', async t => {
  const f = await fixture(t);
  for (const delay of [-1, 1.5, '500', null, false, 5001]) await assert.rejects(f.input({ screenshot_delay_ms: delay }), /RDP_INVALID_INPUT/);
  await assert.rejects(f.input({}, { ...f.context, deadline: Date.now() + 400 }), /RDP_INPUT_TIMEOUT/);
  assert.equal(f.commands.length, 0);
  const pending = f.input({ screenshot_delay_ms: 0 });
  assert.equal(f.commands[0].deadline_ms, f.context.deadline);
  f.reply(f.commands[0], { accepted: true, input_revision: 7 });
  assert.equal((await pending).accepted, true);
  t.mock.timers.tick(5000); await flush();
  assert.equal(f.commands.length, 1);
});

test('cancellation during accepted input preserves the receipt and skips capture', async t => {
  const f = await fixture(t);
  let settled = false;
  const pending = f.input().then(result => { settled = true; return result; });
  f.controller.abort(new Error('cancelled input')); await flush();
  assert.equal(settled, false);
  f.reply(f.commands[0], { accepted: true, input_revision: 7 });
  const result = await pending;
  assert.equal(result.accepted, true); assert.match(result.screenshot_error, /cancelled input/);
  assert.equal(f.commands.length, 1);
});

for (const phase of ['wait', 'capture']) for (const failure of ['cancel', 'disconnect', 'stop']) {
  test(`${failure} during screenshot ${phase} preserves input and cancels observation`, async t => {
    const f = await fixture(t);
    const pending = f.input();
    f.reply(f.commands[0], { accepted: true, input_revision: 7 }); await flush();
    if (phase === 'capture') { t.mock.timers.tick(500); await flush(); }
    if (failure === 'cancel') f.controller.abort(new Error('cancelled observation'));
    else if (failure === 'disconnect') {
      f.children[0].emitResult({ status: 'connection_failed' });
      await f.connect();
      assert.equal(f.children.length, 2);
    } else await f.backend.deactivate();
    const result = await pending;
    assert.equal(result.accepted, true); assert.ok(result.screenshot_error);
    if (phase === 'capture') f.reply(f.commands[1], shot()); // Late image cannot overwrite the confirmed result.
    t.mock.timers.tick(5000); await flush();
    assert.equal(f.commands.length, phase === 'capture' ? 2 : 1);
    assert.ok(f.commands.every(command => command.child === f.children[0]), 'Never redirect observation to a replacement session');
  });
}

test('capture timeout and errors preserve successful input; input failure takes no screenshot', async t => {
  const f = await fixture(t);
  const timed = f.input({}, { ...f.context, deadline: Date.now() + 1000 });
  f.reply(f.commands.at(-1), { accepted: true }); await flush();
  t.mock.timers.tick(500); await flush();
  assert.equal(f.commands.at(-1).method, 'screenshot');
  t.mock.timers.tick(500); await flush();
  assert.equal((await timed).screenshot_error, 'RDP_SCREENSHOT_TIMEOUT');
  for (const error of ['RDP_SCREENSHOT_BUSY', 'RDP_FRAME_UNAVAILABLE', 'RDP_SCREENSHOT_FAILED']) {
    const pending = f.input(); f.reply(f.commands.at(-1), { accepted: true }); await flush();
    t.mock.timers.tick(500); await flush();
    f.reply(f.commands.at(-1), undefined, error);
    const result = await pending;
    assert.equal(result.accepted, true); assert.equal(result.screenshot_error, error);
  }
  const pending = f.input(); const rejected = assert.rejects(pending, /RDP_INPUT_TIMEOUT/);
  f.reply(f.commands.at(-1), undefined, 'RDP_INPUT_TIMEOUT'); await rejected;
  const count = f.commands.length;
  t.mock.timers.tick(5000); await flush(); assert.equal(f.commands.length, count);
});

for (const interval of [undefined, 0, 50, 1000]) test(`input interval defaults to 100 ms and preserves explicit ${interval}`, async t => {
  const f = await fixture(t);
  const pending = f.input({ screenshot_delay_ms: 0, ...(interval === undefined ? {} : { interval_ms: interval }) });
  assert.equal(f.commands[0].interval_ms, interval ?? 100);
  f.reply(f.commands[0], { accepted: true, input_revision: 7 });
  await pending;
});
