// O endereço antigo (Vercel) leva pro novo, inclusive em quem já tinha o app antigo guardado no celular.
const { test, expect } = require('@playwright/test');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const RAIZ = path.join(__dirname, '..'), NOVO = 'https://quem-fica.web.app';
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const V = JSON.parse(fs.readFileSync(path.join(RAIZ, 'vercel.json'), 'utf8')), CAB = V.headers[0].headers, REGRA = new RegExp(`^${V.rewrites[0].source}$`);
let srv, base, pasta;
test.beforeAll(async () => {
  srv = http.createServer((req, res) => {
    const p = new URL(req.url, 'http://x').pathname;
    let f = path.join(RAIZ, pasta, p === '/' ? 'index.html' : p);
    if (pasta === 'desvio') { CAB.forEach(h => res.setHeader(h.key, h.value)); if (!fs.existsSync(f) && REGRA.test(p)) f = path.join(RAIZ, pasta, 'index.html'); }
    else if (!path.extname(f)) f += '.html';
    if (!fs.existsSync(f)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': TIPO[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(0, 'localhost', r)); base = `http://localhost:${srv.address().port}`;
});
test.afterAll(() => srv.close());
test.beforeEach(async ({ page }) => { pasta = 'desvio'; await page.route(NOVO + '/**', r => r.fulfill({ contentType: 'text/html', body: 'app novo' })); });
const comDados = page => page.addInitScript(() => { if (location.hostname === 'localhost') localStorage.setItem('quemfica.v1', JSON.stringify({ players: [{ id: 1, n: 'Ana' }], evs: [], h: [] })); });

for (const link of ['/', '/?c=abc123&j=e1#x', '/guia', '/privacidade'])
  test(`link antigo ${link} abre o mesmo link no endereço novo`, async ({ page }) => {
    await page.goto(base + link).catch(() => {});
    await expect(page).toHaveURL(NOVO + link);
  });

test('quem tem dados sem conta salva o backup antes de ir, e o link de convite não se perde', async ({ page }) => {
  await page.addInitScript(() => { navigator.canShare = undefined; });
  await comDados(page);
  await page.goto(base + '/?c=abc123');
  await expect(page.locator('#dados')).toBeVisible();
  const [arq] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Salvar backup' }).click()]);
  expect(arq.suggestedFilename()).toMatch(/^quemfica-backup-\d{4}-\d\d-\d\d\.json$/);
  expect(JSON.parse(fs.readFileSync(await arq.path(), 'utf8')).players[0].n).toBe('Ana');
  await expect(page.locator('#salvo')).toContainText('Backup salvo');
  await page.getByRole('link', { name: 'Abrir o endereço novo' }).click();
  await expect(page).toHaveURL(NOVO + '/?c=abc123');
  await page.goto(base + '/').catch(() => {}); // já viu: vai direto
  await expect(page).toHaveURL(NOVO + '/');
  await page.goto(base + '/?backup'); // e dá pra voltar ao aviso
  await expect(page.locator('#dados')).toBeVisible();
});

test('app antigo guardado no celular: abre o desvio, some a cópia velha e os dados ficam', async ({ page }) => {
  pasta = 'web';
  await page.route('**/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.QF_FIREBASE=null' }));
  await page.goto(base);
  await page.evaluate(async () => { await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; }); // no app, só em https
  await page.reload();
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await comDados(page);
  pasta = 'desvio';
  await page.goto(base);
  await expect(page.locator('#dados')).toBeVisible();
  await expect.poll(() => page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); if (r) r.update().catch(() => {}); return [!!r, (await caches.keys()).length]; }), { timeout: 15000 }).toEqual([false, 0]);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('quemfica.v1')).players.length)).toBe(1);
});
