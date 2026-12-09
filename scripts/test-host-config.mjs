import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const host = resolve('../Anas');
const require = createRequire(join(host, 'package.json'));
const { _electron: electron } = require('playwright');
const { expect } = require('playwright/test');
const { pluginPage, windowCount } = require('./scripts/electron-plugin-helpers.cjs');
await mkdir(resolve('tmp'), { recursive: true });
const directory = await mkdtemp(resolve('tmp/host-config-'));
const data = join(directory, 'data'), peer = join(directory, 'peer');
const oldInstallation = join(data, 'db/plugins/rdp/anas-installation.json');
await mkdir(join(data, 'db/plugins/rdp'), { recursive: true });
await writeFile(oldInstallation, '{damaged obsolete host settings');
await writeFile(join(data, 'db/plugins/rdp/state.json'), JSON.stringify({ version: 0, values: { home_open_location: 'window' } }));
await mkdir(peer);
await writeFile(join(peer, 'PLUGIN.json'), JSON.stringify({ version: 0, id: 'order-peer', name: 'Order peer', plugin_version: '1.0.0', api_version: 2, ui: 'index.html' }));
await writeFile(join(peer, 'index.html'), '<p>Ordering fixture</p>');
const env = { ...process.env, ANAS_SKIP_SINGLE_INSTANCE_LOCK: '1' }; delete env.ELECTRON_RUN_AS_NODE;
let application, page;
async function launch() {
  application = await electron.launch({ executablePath: require('electron'), args: [host, '--data-dir', data], cwd: host, env, timeout: 45000 });
  page = await application.firstWindow();
  await page.locator('[data-agent-composer-input]').waitFor({ timeout: 45000 });
}
async function settings() {
  if (!await page.locator('[data-settings-tab="plugins"]').isVisible()) {
    await page.locator('.sidebar-settings').click();
    await page.getByRole('menuitem', { name: 'Settings', exact: true }).click();
  }
  await page.locator('[data-settings-tab="plugins"]').click();
}
async function install(path, id) {
  await settings();
  await application.evaluate(({ dialog }, path) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] }); }, path);
  await page.getByRole('button', { name: 'Install plugin', exact: true }).click();
  await expect.poll(() => page.evaluate(id => window.gale.plugins.list().then(items => items.some(item => item.id === id && !item.error)), id)).toBe(true);
}
async function stored() { return JSON.parse(await readFile(join(data, 'config/plugins.json'), 'utf8')); }
async function home() { return page.evaluate(() => window.gale.plugins.invoke('rdp', 'host.home')); }
async function ids() { return page.evaluate(() => window.gale.plugins.list().then(items => items.map(item => item.id))); }
try {
  await launch();
  await page.evaluate(() => window.gale.config.updateSettings({ language: 'en' }));
  await page.reload();
  await page.locator('[data-agent-composer-input]').waitFor();
  await install(resolve('dist/PLUGIN.json'), 'rdp');
  assert.equal((await home()).location, 'sidebar');
  assert.equal(await readFile(oldInstallation, 'utf8'), '{damaged obsolete host settings');
  await install(join(peer, 'PLUGIN.json'), 'order-peer');
  await page.getByRole('button', { name: 'Remote Desktop', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Move up', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Move down', exact: true }).click();
  await expect.poll(ids).toEqual(['order-peer', 'rdp']);
  await expect(page.getByRole('button', { name: 'Remote Desktop', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Move down', exact: true })).toBeDisabled();
  await page.getByRole('radiogroup', { name: 'Home page opens in', exact: true }).getByText('Window', { exact: true }).click();
  await expect.poll(async () => (await stored()).plugins.find(item => item.id === 'rdp').home_open_location).toBe('window');
  for (const id of ['rdp', 'order-peer']) await page.evaluate(id => window.gale.plugins.setShowInTitlebar(id, true), id);
  await page.screenshot({ path: join(directory, 'plugin-order.png') });
  await page.getByRole('button', { name: 'Back to app', exact: true }).click();
  const shortcuts = page.locator('.workspace-launcher').getByRole('button', { name: /^(Order peer|Remote Desktop)$/ });
  await expect.poll(() => shortcuts.evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-label')))).toEqual(['Order peer', 'Remote Desktop']);
  await page.getByRole('button', { name: 'Workspace menu', exact: true }).click();
  await expect(page.locator('.workspace-menu [role="group"][aria-label="Plugins"] .ui-menu-item-row')).toHaveText(['Order peer', 'Remote Desktop']);
  await page.getByRole('menuitem', { name: 'Remote Desktop', exact: true }).click();
  await expect.poll(() => windowCount(application)).toBe(2);
  const frame = await pluginPage(application, 'rdp', 'main', 'window');
  const profile = await frame.evaluate(() => anas.backend.call('profiles.save', { name: 'Retained server', host: '127.0.0.1', port: 3389, username: 'fixture', passwordAction: 'remove' }));
  await application.close();
  await launch();
  assert.deepEqual(await ids(), ['order-peer', 'rdp']);
  assert.equal((await home()).location, 'window');
  await page.evaluate(() => window.gale.plugins.uninstall('rdp'));
  assert.equal((await stored()).plugins.find(item => item.id === 'rdp').home_open_location, 'window');
  assert.equal((await stored()).plugins.find(item => item.id === 'rdp').key, undefined);
  await install(resolve('dist/PLUGIN.json'), 'rdp');
  assert.equal((await home()).location, 'window');
  const reinstalled = await page.evaluate(() => window.gale.plugins.list().then(items => items.find(item => item.id === 'rdp')));
  assert.equal(reinstalled.enabled, true); assert.equal(reinstalled.showInTitlebar, false);
  const saved = await page.evaluate(id => window.gale.plugins.invoke('rdp', 'backend.call', { method: 'profiles.get', params: { id } }), profile.id);
  assert.equal(saved.name, 'Retained server');
  assert.equal(await readFile(oldInstallation, 'utf8'), '{damaged obsolete host settings');
  await page.evaluate(() => window.gale.plugins.uninstall('rdp', true));
  assert.equal((await stored()).plugins.some(item => item.id === 'rdp'), false);
  await assert.rejects(stat(join(data, 'db/plugins/rdp')), { code: 'ENOENT' });
  assert.deepEqual(await ids(), ['order-peer']);
  console.log('Passed: existing RDP package, ignored obsolete host data, add/move/delete toolbar, shared settings/menu/titlebar order, window home, restart persistence, retained profiles, and explicit data removal.');
  console.log(`Evidence: ${directory}`);
} finally { await application?.close(); }
