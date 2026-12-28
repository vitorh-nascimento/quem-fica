// Animações e sons (web/movimento.js), no modo sem conta. O áudio é trocado por um contador.
const { test, expect } = require('@playwright/test');

const NOMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Felipe'];
async function abre(page, mais = {}) {
  await page.route('**/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.QF_FIREBASE=null' }));
  await page.addInitScript(({ NOMES, mais }) => {
    window.SONS = 0; window.MEXEU = [];
    const p = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }), no = () => ({ frequency: p(), gain: p(), connect() {}, start() { window.SONS++; }, stop() {} });
    window.AudioContext = class { currentTime = 0; state = 'running'; destination = {}; createOscillator = no; createGain = no; };
    const anima = Element.prototype.animate;
    Element.prototype.animate = function (...a) { window.MEXEU.push(this.className || this.tagName); return anima.apply(this, a); };
    if (localStorage.getItem('quemfica.v1')) return;
    const d = new Date(), z = n => String(n).padStart(2, '0'), hoje = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
    localStorage.setItem('quemfica.v1', JSON.stringify({
      players: NOMES.map((n, i) => ({ id: i + 1, n, l: 3, p: '', g: '', fx: false, mensal: false, mok: true, furos: 0 })), nid: 7, eid: 1, sp: 'volei', per: 2, rule: 'fila', max: 0,
      tgt: { volei: 2, futebol: 2, basquete: 15, futevolei: 18 }, by2: { volei: false }, dur: { volei: 0 }, house: {}, pairs: [], mix: false, m: 1, st: { a: 0, b: 0 }, clk: { left: 0, run: false, at: 0 }, ev: [], h: [],
      evs: [{ id: 'e1', n: 'Vôlei', sp: 'volei', rep: true, dow: d.getDay(), date: '', t: '19:00', f: '21:00', loc: 'Quadra', addr: '', vagas: 0, pay: 'free', val: 0, mval: 0, prazo: 6, min: 4, paid: {} }],
      pres: { ['e1@' + hoje]: Object.fromEntries(NOMES.map((n, i) => [i + 1, { s: 'vai', at: i + 1 }])) }, live: 'e1', dia: hoje, tab: 'agenda', evOpen: 'e1', step: 'placar', sf: 'hoje', stat: 'pt', noInstall: true,
      present: [1, 2, 3, 4, 5], A: [1, 2], B: [3, 4], Q: [5], ...mais,
    }));
  }, { NOMES, mais });
  await page.goto('/');
  await placar(page);
}
async function placar(page) { await page.getByRole('button', { name: /Vôlei Toda/ }).click(); await act(page, 'step:placar').click(); }
const act = (page, a) => page.locator(`[data-act="${a}"]`).first();
const zera = page => page.evaluate(() => { SONS = 0; MEXEU = []; });
const viu = page => page.evaluate(() => ({ sons: SONS, mexeu: MEXEU }));
const ponto = async (page, lado) => { await act(page, `add:${lado}:1`).click(); await page.locator('#sheet [data-act^="who:"]').first().click(); };

test('ponto vira a plaquinha e faz som; trocar de aba não faz nada', async ({ page }) => {
  await abre(page);
  await act(page, 'step:times').click(); await act(page, 'step:placar').click();
  expect(await viu(page)).toEqual({ sons: 0, mexeu: [] });
  await act(page, 'add:a:1').click();
  const v = await viu(page);
  expect(v.sons).toBeGreaterThan(0);
  expect(v.mexeu).toEqual(['side a', 'big']);
  // quem fez o ponto: o nome sobe no lado do time e some sozinho
  await page.locator('#sheet').getByRole('button', { name: 'Ana' }).click();
  await expect(page.locator('.autor')).toHaveText('Ana +1');
  await expect(page.locator('.autor')).toHaveCount(0);
  await act(page, 'add:b:1').click(); await act(page, 'close').click();
  await expect(page.locator('.autor')).toHaveCount(0); // não sei: sem nome
});

test('fim de partida, sorteio, moeda e chamada: cada um tem gesto e som', async ({ page }) => {
  await abre(page);
  await ponto(page, 'a'); await zera(page); await ponto(page, 'a');
  await expect(page.locator('#sheet')).toContainText('Laranja venceu');
  let v = await viu(page);
  expect(v.sons).toBeGreaterThan(5); // ponto + apito
  expect(v.mexeu).toContain('rr');
  await zera(page); await act(page, 'finok').click();
  expect((await viu(page)).mexeu).toEqual(['big', 'big']); // as duas plaquinhas voltam pro zero
  await act(page, 'moeda').click(); await zera(page); await act(page, 'moeda:joga').click();
  v = await viu(page);
  expect(v.sons).toBeGreaterThan(0);
  expect(v.mexeu[0]).toMatch(/^disco [ab]$/);
  // a face virada pra cima é a do time que ganhou
  await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished)).then(() => 0));
  const lado = v.mexeu[0].slice(-1);
  await expect(page.locator('.moedares')).toContainText(lado === 'a' ? 'Laranja' : 'Azul');
  expect(await page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('.disco')).transform).m22)).toBeCloseTo(lado === 'a' ? 1 : -1);
  await act(page, 'close').click();
  await act(page, 'step:times').click(); await zera(page); await act(page, 'draw').click(); await act(page, 'draw:todos').click();
  v = await viu(page);
  expect([v.sons, v.mexeu.length]).toEqual([4, 4]); // um por nome
  await page.locator('#sheet').getByRole('button', { name: 'Bora jogar' }).click(); await act(page, 'step:chamada').click();
  if (!await page.locator('#chegou[open]').count()) await page.locator('#chegou summary').click();
  await zera(page); await act(page, 'pres:6').click();
  expect(await viu(page)).toEqual({ sons: 1, mexeu: ['check on'] });
});

test('botão Som: desliga, continua desligado ao reabrir, e a animação segue', async ({ page }) => {
  await abre(page);
  await page.getByRole('button', { name: 'Som: sim' }).click();
  await page.reload(); await placar(page);
  await expect(page.getByRole('button', { name: 'Som: não' })).toBeVisible();
  await zera(page); await act(page, 'add:b:1').click();
  expect(await viu(page)).toEqual({ sons: 0, mexeu: ['side b', 'big'] });
});

test('menos movimento no celular: nada anima, e o som continua', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abre(page);
  await act(page, 'add:a:1').click();
  const v = await viu(page);
  expect(v.mexeu).toEqual([]);
  expect(v.sons).toBeGreaterThan(0);
});

test('acabou o tempo: o apito toca uma vez', async ({ page }) => {
  await abre(page, { dur: { volei: 1 }, clk: { left: 1, run: false, at: 0 } });
  await zera(page); await act(page, 'clk').click();
  await expect.poll(async () => (await viu(page)).sons, { timeout: 5000 }).toBe(2); // tom e tremor
  await page.waitForTimeout(600);
  expect((await viu(page)).sons).toBe(2);
});

test('sem áudio ou sem movimento.js, o placar funciona igual', async ({ page }) => {
  await page.route('**/movimento.js', r => r.abort());
  await abre(page);
  await expect(page.locator('[data-act="som"]')).toHaveCount(0);
  await ponto(page, 'a'); await ponto(page, 'a');
  await act(page, 'finok').click();
  await expect(page.locator('.side.a .big')).toHaveText('0');
});

test('a tela redesenhada no meio da animação retoma de onde estava, sem repetir o som', async ({ page }) => {
  await abre(page);
  const v = await page.evaluate(async () => {
    document.querySelector('[data-act="add:a:1"]').click();
    await new Promise(r => setTimeout(r, 60));
    const sons = SONS; QF_REFEZ();
    const a = document.querySelector('.side.a .big').getAnimations().at(-1);
    const r = { vezes: MEXEU.length, em: a.currentTime, mais: SONS - sons };
    await new Promise(r => setTimeout(r, 500)); QF_REFEZ();
    return { ...r, depois: MEXEU.length };
  });
  expect(v.em).toBeGreaterThan(40);
  expect(v).toMatchObject({ vezes: 4, mais: 0, depois: 4 });
});
