// Parar de jogar no meio do dia, melhor de 3 e zerar o placar (modo sem conta).
const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.route('**/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.QF_FIREBASE=null' }));
  await page.clock.setFixedTime(new Date('2026-12-10T10:00:00'));
  await page.goto('/');
});
const act = (page, a) => page.locator(`[data-act="${a}"]`).first();
const sheet = page => page.locator('#sheet');
const state = page => page.evaluate(() => { dispatchEvent(new Event('x')); return JSON.parse(localStorage.getItem('quemfica.v1')); });
const NOMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Felipe', 'Gabi', 'Hugo', 'Iris', 'Jonas'];

/* jogo de hoje no placar, com esta situação. Jogador 1 = Ana, 2 = Bruno... */
async function jogo(page, { A, B, Q = [], h = [], ...mais }) {
  await page.evaluate(({ A, B, Q, h, mais, NOMES }) => {
    const jog = (n, i) => ({ id: i + 1, n, l: 3, p: '', g: '', fx: false, mensal: false, mok: true, furos: 0 });
    const pres = Object.fromEntries([...A, ...B, ...Q].map((id, i) => [id, { s: 'vai', at: i + 1 }]));
    localStorage.setItem('quemfica.v1', JSON.stringify({
      players: NOMES.map(jog), nid: 11, eid: 1, sp: 'volei', per: A.length, rule: 'fila', max: 0, tgt: { volei: 2, futebol: 2, basquete: 15, futevolei: 18 },
      by2: { volei: false }, dur: { volei: 0 }, house: {}, pairs: [], mix: false, m: h.length + 1, st: { a: 0, b: 0 }, clk: { left: 0, run: false, at: 0 }, ev: [],
      evs: [{ id: 'e1', n: 'Vôlei de quinta', sp: 'volei', rep: true, dow: 4, date: '', t: '19:00', f: '21:00', loc: 'Quadra', addr: '', vagas: 0, pay: 'free', val: 0, mval: 0, prazo: 6, min: 4, paid: {} }],
      pres: { 'e1@2026-12-10': pres }, live: 'e1', dia: '2026-12-10', tab: 'agenda', step: 'placar', sf: 'hoje', stat: 'pt', noInstall: true,
      present: [...A, ...B, ...Q], A, B, Q, h: h.map((x, i) => ({ m: h.length - i, sp: 'volei', sa: 2, sb: 0, w: 'a', q: [], d: '2026-12-10', jg: 'e1', ...x })), ...mais,
    }));
    Storage.prototype.setItem = () => {};
  }, { A, B, Q, h, mais, NOMES });
  await page.reload();
  await page.getByRole('button', { name: /Vôlei de quinta/ }).click();
  await act(page, 'step:placar').click();
}
const ponto = async (page, lado) => { await act(page, `add:${lado}:1`).click(); await sheet(page).locator('[data-act^="who:"]').first().click(); };
const vence = async (page, lado) => { await ponto(page, lado); await ponto(page, lado); };
async function descansa(page, ...ids) {
  for (const id of ids) await act(page, `saix:${id}`).click();
  await act(page, 'sairok').click();
}
async function marcaSaida(page, ...ids) { // o resto do dia
  for (const id of ids) { await act(page, `saix:${id}`).click(); await act(page, `said:${id}:1`).click(); }
  await act(page, 'sairok').click();
}

test('chegou no placar da regra: o fim aparece sozinho, e voltar não salva nada', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6] });
  await ponto(page, 'a');
  await expect(sheet(page)).not.toHaveClass(/on/);
  await ponto(page, 'a');
  await expect(sheet(page)).toContainText('Laranja venceu 2 × 0');
  expect((await state(page)).h).toHaveLength(0);
  await sheet(page).getByRole('button', { name: 'Voltar ao jogo' }).click();
  await act(page, 'minus:a').click();
  await expect(page.locator('.side.a .big')).toHaveText('1');
});

test('sai no fim da partida: ela conta pra quem saiu, e a fila anda na mesma ordem', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6, 7] });
  await vence(page, 'a');
  await act(page, 'sair:fim').click();
  await marcaSaida(page, 3); // do time que perdeu
  await expect(sheet(page)).toContainText('Para por hoje');
  await act(page, 'finok').click();
  const s = await state(page);
  expect(s.h[0].b).toEqual([3, 4]);
  expect([s.A, s.B, s.Q]).toEqual([[1, 2], [5, 6], [7, 4]]);
  expect(s.fora).toEqual([3]);
  expect(s.present).not.toContain(3);
  expect(s.pres['e1@2026-12-10'][3]).toEqual({ s: 'vai', at: 3 }); // sem falta
});

test('sai alguém do time que venceu: o 1º da fila completa o time e os seguintes entram no outro', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6, 7] });
  await vence(page, 'a');
  await act(page, 'sair:fim').click();
  await marcaSaida(page, 1);
  await expect(sheet(page)).toContainText('Completa o Laranja');
  await act(page, 'finok').click();
  const s = await state(page);
  expect([s.A, s.B, s.Q]).toEqual([[2, 5], [6, 7], [3, 4]]);
  expect(s.st).toEqual({ a: 1, b: 0 });
});

for (const [fim, mais] of [
  ['finok:mix', {}], ['finde', {}], ['finok', { max: 1 }], ['finok', { rule: 'sorteio' }],
  ['finmix', { Q: [] }], ['finso', { Q: [] }], ['finok', { Q: [] }],
]) test(`quem saiu não volta, ninguém some e os times ficam parelhos: ${fim} ${JSON.stringify(mais)}`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const sai of [[1], [1, 5], [3, 4]]) {
    await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6, 7], ...mais });
    const antes = (await state(page)).present, ids = sai.filter(id => antes.includes(id));
    await vence(page, 'a');
    await act(page, 'sair:fim').click();
    await marcaSaida(page, ...ids);
    await act(page, fim).click();
    const s = await state(page), todos = [...s.A, ...s.B, ...s.Q];
    expect([...todos].sort(), `saíram ${ids}`).toEqual(antes.filter(id => !ids.includes(id)).sort());
    expect(Math.abs(s.A.length - s.B.length), `saíram ${ids}`).toBeLessThan(2);
    expect(s.h.map(h => [h.a, h.b])).toEqual([[[1, 2], [3, 4]]]);
  }
});

test('sai no meio da partida: o 1º da fila entra na vaga, o placar fica; voltou vai pro fim da fila', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6] });
  await ponto(page, 'a');
  await act(page, 'sair').click();
  await expect(act(page, 'sairok')).toBeDisabled();
  await marcaSaida(page, 2);
  await expect(page.locator('.note').first()).toContainText('Bruno parou por hoje. Não conta falta. Elisa entrou no Laranja.');
  await expect(page.locator('.side.a .big')).toHaveText('1');
  let s = await state(page);
  expect([s.A, s.B, s.Q]).toEqual([[1, 5], [3, 4], [6]]);
  await act(page, 'step:times').click();
  await expect(page.getByRole('heading', { name: /Pararam por hoje/ })).toBeVisible();
  await page.getByRole('button', { name: 'Bruno voltou a jogar' }).click();
  s = await state(page);
  expect([s.Q, s.fora]).toEqual([[6, 2], []]);
});

test('quem parou fica fora do sorteio, e o descanso dos outros não muda', async ({ page }) => {
  // 6 descansou na última; 5 jogou 2 seguidas. Com ou sem a saída do 7, a vez continua sendo do 6
  await jogo(page, { A: [1], B: [5], Q: [6, 7], rule: 'sorteio', h: [{ a: [1], b: [5], q: [6, 7] }, { a: [6], b: [5], q: [1] }] });
  await act(page, 'sair').click();
  await marcaSaida(page, 7);
  await vence(page, 'a');
  await act(page, 'finok').click();
  let s = await state(page);
  expect([s.B, s.Q]).toEqual([[6], [5]]);
  await act(page, 'step:times').click();
  await act(page, 'draw').click();
  await act(page, 'draw:todos').click();
  s = await state(page);
  expect([...s.A, ...s.B, ...s.Q].sort()).toEqual([1, 5, 6]);
});

test('melhor de 3: mesmos times, placar zerado, 2 vitórias fecham e valem 1 na sequência', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6], md: { volei: 3 } });
  await vence(page, 'a');
  await expect(sheet(page)).toContainText('Laranja 1 × 0 Azul');
  await act(page, 'finde').click();
  await expect(page.locator('.side.a .big')).toHaveText('0');
  await expect(page.locator('.jogos b')).toHaveText(['1', '0']);
  let s = await state(page);
  expect([s.A, s.B, s.Q, s.st]).toEqual([[1, 2], [3, 4], [5, 6], { a: 0, b: 0 }]);
  await vence(page, 'b');
  await expect(sheet(page)).toContainText('Laranja 1 × 1 Azul');
  await act(page, 'finde').click();
  await vence(page, 'a');
  await expect(sheet(page)).toContainText('Fechou a melhor de 3: Laranja 2 × 1 Azul');
  await act(page, 'finok').click();
  s = await state(page);
  expect(s.h).toHaveLength(3);
  expect([s.A, s.B, s.Q, s.st]).toEqual([[1, 2], [5, 6], [3, 4], { a: 1, b: 0 }]);
  await expect(page.locator('.jogos b')).toHaveText(['0', '0']);
});

test('melhor de 3: alguém para depois do 1º jogo e a contagem continua', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6], md: { volei: 3 } });
  await vence(page, 'a');
  await act(page, 'sair:fim').click();
  await marcaSaida(page, 4);
  await expect(sheet(page)).toContainText('Laranja 1 × 0 Azul');
  await act(page, 'finde').click();
  expect((await state(page)).B).toEqual([3, 5]);
  await expect(page.locator('.jogos b')).toHaveText(['1', '0']);
});

test('melhor de 3: revanche sem ninguém na fila começa outra contagem', async ({ page }) => {
  await jogo(page, { A: [1], B: [2], md: { volei: 3 }, h: [{ a: [1], b: [2] }] });
  await vence(page, 'a');
  await expect(sheet(page)).toContainText('Fechou a melhor de 3');
  await act(page, 'finok').click();
  await expect(page.locator('.jogos b')).toHaveText(['0', '0']);
});

test('zerar placar: mesmos times, nada salvo', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6] });
  await expect(act(page, 'zplacar')).toHaveCount(0);
  await ponto(page, 'b');
  await act(page, 'zplacar').click();
  await act(page, 'zplacarok').click();
  await expect(page.locator('.side.b .big')).toHaveText('0');
  const s = await state(page);
  expect([s.A, s.B, s.Q, s.h]).toEqual([[1, 2], [3, 4], [5, 6], []]);
});

test('Regras: liga a melhor de 3 e sai no texto do WhatsApp', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4] });
  await act(page, 'step:regras').click();
  await act(page, 'md:3').click();
  await act(page, 'rshare').click();
  await expect(sheet(page)).toContainText('melhor de 3 jogos');
});

test('primeira visita: dá pra abrir um exemplo sem procurar em Ajustes', async ({ page }) => {
  await page.getByRole('button', { name: 'Ver com um exemplo' }).click();
  await act(page, 'demook').click();
  await expect(page.getByRole('button', { name: /Vôlei na areia/ })).toBeVisible();
});

test('guia de uso: abre por Ajustes e volta pro app', async ({ page }) => {
  await act(page, 'tab:galera').click();
  await act(page, 'grpseg:ajustes').click();
  await page.getByRole('link', { name: 'Como usar' }).click();
  await expect(page.getByRole('heading', { name: 'Como usar o Quem Fica' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page.getByRole('link', { name: /Abrir o Quem Fica/ }).click();
  await expect(page.getByRole('heading', { name: /Próximos jogos/ })).toBeVisible();
});

test('no dia seguinte, quem parou volta a contar, e a melhor de 3 continua ligada', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5], fora: [6], saiu: { d: '2026-12-10', m: { 6: 1 } }, md: { volei: 3 } });
  expect((await state(page)).fora).toEqual([6]);
  await page.clock.setFixedTime(new Date('2026-12-17T10:00:00'));
  await page.reload();
  await expect.poll(async () => (await state(page)).fora).toEqual([]); // zera sozinho, antes da chamada
  await page.getByRole('button', { name: /Vôlei de quinta/ }).click();
  await act(page, 'step:chamada').click();
  await page.getByRole('button', { name: 'Fazer a chamada deste jogo' }).click();
  await page.getByRole('button', { name: 'Começar com 0' }).click();
  await act(page, 'step:chamada').click();
  await expect(page.getByRole('button', { name: 'Marcar presente: Felipe' })).toBeVisible();
  const s = await state(page);
  expect([s.fora, s.present, s.md]).toEqual([[], [], { volei: 3 }]);
});

test('melhor de 3: quem parou e voltou pra fila não apaga a contagem', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6], md: { volei: 3 } });
  await vence(page, 'a');
  await act(page, 'sair:fim').click();
  await marcaSaida(page, 4);
  await act(page, 'finde').click();
  await act(page, 'step:chamada').click();
  await page.getByRole('button', { name: 'Diego voltou a jogar' }).click();
  await act(page, 'step:placar').click();
  const s = await state(page);
  expect([s.fora, s.Q]).toEqual([[], [6, 4]]);
  await expect(page.locator('.jogos b')).toHaveText(['1', '0']);
});

test('repetir os times: a sequência é de quem venceu a última', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6], max: 2, st: { a: 1, b: 0 } });
  await vence(page, 'b');
  await act(page, 'finde').click();
  expect((await state(page)).st).toEqual({ a: 0, b: 1 });
  await vence(page, 'a');
  await expect(sheet(page)).not.toContainText('os dois times saem');
});

test('versão antiga do app deixou a lista de quem parou suja: ontem não conta, e quem está presente não parou', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5], fora: [6], saiu: { d: '2026-12-09', m: { 6: 1 } } });
  await act(page, 'step:chamada').click();
  await expect(page.getByText('Pararam por hoje')).toHaveCount(0);
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6], fora: [6, 7], saiu: { d: '2026-12-10', m: { 6: 1, 7: 1 } } });
  await act(page, 'step:chamada').click();
  await expect(page.getByRole('button', { name: 'Gabi voltou a jogar' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Felipe voltou a jogar' })).toHaveCount(0);
});

test('descansar 1 partida: fica fora da próxima, vai pro fim da fila e volta sozinho', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5] });
  await vence(page, 'a');
  await sheet(page).getByRole('button', { name: 'Alguém vai descansar?' }).click();
  await descansa(page, 1); // do time que venceu
  await expect(sheet(page)).toContainText('Descansa 1 partida');
  await act(page, 'finok').click();
  let s = await state(page);
  expect([s.fora, s.present]).toEqual([[], [1, 2, 3, 4, 5]]);
  expect(s.Q).toEqual([1]);
  expect([...s.A, ...s.B].sort()).toEqual([2, 3, 4, 5]);
  await expect(page.locator('.note').first()).toContainText('Ana descansa 1 partida e volta pra fila.');
  await vence(page, 'a');
  await act(page, 'finok').click();
  s = await state(page);
  expect(s.B).toContain(1); // voltou sem ninguém mexer
});

for (const [fim, mais] of [
  ['finok:mix', {}], ['finde', {}], ['finok', { max: 1 }], ['finok', { rule: 'sorteio' }], ['finmix', { Q: [] }], ['finso', { Q: [] }], ['finok', { Q: [] }],
]) test(`quem descansa não entra na próxima e ninguém some: ${fim} ${JSON.stringify(mais)}`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const sai of [[1], [1, 5], [3, 4]]) {
    await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6, 7], ...mais });
    const antes = (await state(page)).present, ids = sai.filter(id => antes.includes(id));
    await vence(page, 'a');
    await act(page, 'sair:fim').click();
    await descansa(page, ...ids);
    await act(page, fim).click();
    const s = await state(page);
    expect([...s.A, ...s.B, ...s.Q].sort(), `descansam ${ids}`).toEqual([...antes].sort());
    expect(s.Q.slice(-ids.length).sort(), `descansam ${ids}`).toEqual(ids);
    expect(Math.abs(s.A.length - s.B.length), `descansam ${ids}`).toBeLessThan(2);
    expect(s.present).toEqual(antes);
  }
});

test('descansar no meio da partida: quem está na fila não entra na próxima; quem está em quadra troca agora', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6] });
  await act(page, 'sair').click();
  await descansa(page, 5);
  await act(page, 'sair').click();
  await expect(act(page, 'saix:5')).toHaveAttribute('aria-pressed', 'true'); // continua marcado
  await act(page, 'sairok').click();
  await vence(page, 'a');
  await expect(sheet(page)).toContainText('Descansa 1 partida');
  await act(page, 'finok').click();
  let s = await state(page);
  expect(s.B).toContain(6); expect(s.Q.at(-1)).toBe(5);
  await act(page, 'sair').click();
  await descansa(page, 1);
  s = await state(page);
  expect(s.A).not.toContain(1); expect(s.Q.at(-1)).toBe(1); expect(s.present).toContain(1);
});

test('um descansa 1 partida e o outro para por hoje, no mesmo toque', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6, 7] });
  await vence(page, 'a');
  await act(page, 'sair:fim').click();
  await act(page, 'saix:3').click(); await act(page, 'saix:4').click(); await act(page, 'said:4:1').click();
  await act(page, 'sairok').click();
  await act(page, 'finok').click();
  const s = await state(page);
  expect([s.B, s.Q, s.fora]).toEqual([[5, 6], [7, 3], [4]]);
});

/* ---------- placar de vôlei, como na TV ---------- */
const lado = (page, s) => page.locator(`.side.${s}`);
const lances = (a, b) => [...Array(a).fill('a'), ...Array(b).fill('b')].map((side, i) => ({ id: i + 1, m: 1, sc: true, side, v: 1, k: 'pt', pid: null, t: '10:00' }));
const placarEm = (page, a, b, mais = {}) => jogo(page, { A: [1, 2], B: [3, 4], ev: lances(a, b), eid: a + b + 1, tgt: { volei: 15 }, by2: { volei: true }, ...mais });

test('vôlei: a bolinha fica com quem fez o último ponto, e volta ao desfazer', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], tgt: { volei: 15 } });
  await expect(page.locator('.bola')).toHaveCount(0); // 0 × 0: o app não sabe quem começa
  await ponto(page, 'a');
  await expect(lado(page, 'a')).toContainText('saque');
  await ponto(page, 'b');
  await expect(lado(page, 'b')).toContainText('saque');
  await expect(page.locator('.bola')).toHaveCount(1);
  await act(page, 'lado').click();
  await expect(lado(page, 'b')).toContainText('saque');
  await act(page, 'undo').click();
  await expect(lado(page, 'a')).toContainText('saque');
  await ponto(page, 'b');
  await act(page, 'minus:b').click();
  await expect(lado(page, 'a')).toContainText('saque');
});

for (const [a, b, by2, tgt, quem] of [[14, 13, true, 15, 'a'], [14, 14, true, 15, ''], [15, 14, true, 15, 'a'], [14, 14, false, 15, 'ab'], [13, 12, true, 15, ''], [14, 13, true, 0, '']])
  test(`vôlei: ponto do jogo em ${a} × ${b}, ${tgt ? 'até ' + tgt : 'placar livre'}${by2 ? ', vira de 2' : ''}`, async ({ page }) => {
    await placarEm(page, a, b, { by2: { volei: by2 }, tgt: { volei: tgt } });
    for (const s of ['a', 'b']) await expect(lado(page, s).locator('.decide')).toHaveCount(quem.includes(s) ? 1 : 0);
  });

test('placar de TV é só do vôlei: futevôlei continua igual', async ({ page }) => {
  await placarEm(page, 14, 3, { sp: 'futevolei', tgt: { futevolei: 15 }, by2: {}, md: { futevolei: 3 },
    evs: [{ id: 'e1', n: 'Vôlei de quinta', sp: 'futevolei', rep: true, dow: 4, date: '', t: '19:00', f: '21:00', loc: 'Quadra', addr: '', vagas: 0, pay: 'free', val: 0, mval: 0, prazo: 6, min: 4, paid: {} }] });
  await expect(page.locator('.side.a .big')).toHaveText('14');
  await expect(page.locator('.bola, .decide, .jogos')).toHaveCount(0);
  await expect(page.locator('.serie')).toContainText('Laranja 0 × 0 Azul');
});

test('placar de vôlei cabe em 320 px sem empurrar o +1', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await placarEm(page, 13, 12, { md: { volei: 3 }, h: [{ a: [1, 2], b: [3, 4] }], ev: lances(13, 12).map(e => ({ ...e, m: 2 })) });
  const antes = await act(page, 'add:a:1').boundingBox();
  await ponto(page, 'a');
  await expect(lado(page, 'a').locator('.decide')).toBeVisible();
  const depois = await act(page, 'add:a:1').boundingBox();
  expect(depois.y).toBe(antes.y);
  const bate = await page.evaluate(() => {
    const s = document.querySelector('.side.a'), r = document.createRange(), q = x => x.getBoundingClientRect();
    r.selectNodeContents(s.querySelector('.big'));
    const n = q(r), j = q(s.querySelector('.jogos')), h = q(s.querySelector('h3')), c = q(s);
    return { numero: n.right > j.left, nome: h.left < c.left || h.right > c.right, tela: document.documentElement.scrollWidth > innerWidth };
  });
  expect(bate).toEqual({ numero: false, nome: false, tela: false });
});

/* ---------- Sortear e Completar respeitam quem descansa ---------- */
const emQuadra = s => [...s.A, ...s.B].sort();
async function sorteia(page, modo) { await act(page, 'step:times').click(); await act(page, 'draw').click(); if (modo) await act(page, `draw:${modo}`).click(); }

for (const modo of ['todos', 'primeiros'])
  test(`Sortear na aba Times deixa quem descansa de fora, até sorteando de novo: ${modo}`, async ({ page }) => {
    for (let i = 0; i < 4; i++) {
      await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6] });
      await vence(page, 'a');
      await act(page, 'sair:fim').click();
      await descansa(page, 1);
      await act(page, 'finok').click();
      await sorteia(page);
      await expect(sheet(page)).toContainText('Ana está descansando');
      await act(page, `draw:${modo}`).click();
      for (let j = 0; j < 3; j++) {
        const s = await state(page);
        expect(emQuadra(s)).not.toContain(1);
        expect(s.Q.at(-1)).toBe(1);
        expect([...s.A, ...s.B, ...s.Q].sort()).toEqual([1, 2, 3, 4, 5, 6]);
        await expect(sheet(page)).toContainText('Ana está descansando');
        await sheet(page).getByRole('button', { name: 'Sortear de novo' }).click();
      }
    }
  });

test('jogou-se a partida sem ela: no sorteio seguinte quem descansou volta', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6] });
  await vence(page, 'a');
  await act(page, 'sair:fim').click();
  await descansa(page, 1);
  await act(page, 'finok').click();
  await vence(page, 'a');
  await act(page, 'finok').click();
  await sorteia(page, 'todos');
  expect(emQuadra(await state(page))).toContain(1); // é quem está há mais tempo sem jogar
  await expect(sheet(page)).not.toContainText('descansando');
});

test('Sortear com gente a menos pergunta antes de chamar quem descansa', async ({ page }) => {
  const prepara = async () => {
    await jogo(page, { A: [1, 2], B: [3, 4] });
    await act(page, 'sair').click();
    await descansa(page, 1);
    await sorteia(page);
    await expect(sheet(page)).toContainText('Falta gente pra completar');
  };
  await prepara();
  await act(page, 'draw:sem').click();
  let s = await state(page);
  expect([emQuadra(s), s.Q, Math.abs(s.A.length - s.B.length)]).toEqual([[2, 3, 4], [1], 1]);
  await prepara();
  await act(page, 'draw:chama').click();
  s = await state(page);
  expect([emQuadra(s), s.Q]).toEqual([[1, 2, 3, 4], []]);
  await expect(sheet(page)).toContainText('Todo mundo joga');
});

test('quem está na fila e pediu descanso não é sorteado, nem depois de zerar o placar', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [5, 6] });
  await act(page, 'sair').click();
  await descansa(page, 5);
  await ponto(page, 'a');
  await act(page, 'zplacar').click();
  await act(page, 'zplacarok').click();
  await vence(page, 'a');
  await expect(sheet(page)).toContainText('Descansa 1 partida');
  await act(page, 'finok').click();
  expect(emQuadra(await state(page))).not.toContain(5);
  await sorteia(page, 'todos');
  expect(emQuadra(await state(page))).not.toContain(5);
});

test('Completar com a fila pula quem descansa e avisa', async ({ page }) => {
  await jogo(page, { A: [1, 2], B: [3, 4], Q: [] });
  await act(page, 'sair').click();
  await descansa(page, 1);
  await act(page, 'step:times').click();
  await expect(page.locator('.list.q')).toContainText('descansando');
  await act(page, 'fill').click();
  await expect(page.locator('.note').first()).toContainText('Ana está descansando');
  expect((await state(page)).Q).toEqual([1]);
});

