// "Como se joga": abre pela aba Regras e pelo placar, no esporte do jogo, pra todo mundo e sem internet.
const { test, expect } = require('@playwright/test');

const QUINTA = new Date('2026-12-10T10:00:00');
const NOME = { volei: 'vôlei', futebol: 'futebol', basquete: 'basquete', futevolei: 'futevôlei' };
const jog = (id, n, mais) => ({ id, n, l: 3, p: '', g: '', fx: false, mensal: false, mok: true, furos: 0, ...mais });
const dados = (sp, mais) => ({
  players: [jog(1, 'Org'), jog(2, 'Bia'), jog(3, 'Zé', { v: true, vev: 'e1' })], nid: 4, dia: '2026-12-10', live: 'e1', present: [1, 2], per: 1, A: [1], B: [2], Q: [],
  evs: [{ id: 'e1', n: 'Jogo da praça', sp, rep: true, dow: 4, date: '', t: '19:00', f: '21:00', loc: '', addr: '', vagas: 0, pay: 'free', val: 0, mval: 0, prazo: 6, min: 2, paid: {} }], ...mais,
});
/* quem: 'org' organiza, 'membro' só participa, 'visitante' entrou só pra este jogo */
const nuvem = (quem, core) => `
const C = window.QF_CLOUD = {
  on: true, status: 'ready', gid: 'g1', error: '', calls: [], grupos: ['g1'], nomes: { g1: 'Firma' }, user: { uid: 'u-eu', nome: 'Bia', email: '', foto: '' },
  group: { nome: 'Firma', dono: 'u-org', admins: ['u-org'${quem === 'org' ? ",'u-eu'" : ''}], membros: ['u-org', 'u-eu'], convite: 'x', marcador: null,
    perfis: { 'u-org': { nome: 'Org', pid: 1 }, 'u-eu': { nome: 'Bia', pid: ${quem === 'visitante' ? "3, visitante: true, jogo: 'e1'" : 2} } } },
  core: ${JSON.stringify(core)}, dias: {}, presencas: {},
  isAdmin: () => ${quem === 'org'}, isOwner: () => false, isVisitor: () => ${quem === 'visitante'}, myGame: () => ${quem === 'visitante' ? "'e1'" : 'null'}, myPid: () => ${quem === 'visitante' ? 3 : 2},
  inviteUrl: () => '', mark() {}, push(s) { C.calls.push(s.sp); }, pres() {}, listGroups: async () => [],
};
setTimeout(() => window.dispatchEvent(new CustomEvent('qfcloud', { detail: { type: 'data' } })));
`;
async function abre(page, quem, core) {
  await page.route('**/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.QF_FIREBASE={}' }));
  await page.route('**/cloud.js', r => r.fulfill({ contentType: 'text/javascript', body: nuvem(quem, core) }));
  await page.route('https://www.gstatic.com/**', r => r.abort());
  await page.clock.setFixedTime(QUINTA);
  await page.goto('/');
  await page.getByRole('button', { name: /Jogo da praça/ }).first().click();
}
const sheet = page => page.locator('#sheet');
const passo = (page, p) => page.locator(`.steps [data-act="step:${p}"]`).click();
const abreComo = page => page.locator('#view').getByRole('button', { name: 'Como se joga' }).click();
async function confere(page, sp) {
  await expect(sheet(page).getByRole('heading', { level: 3 })).toHaveText('Como se joga ' + NOME[sp]);
  await expect(sheet(page).locator('.espseg [aria-pressed=true]')).toHaveAttribute('data-act', 'como:' + sp);
}

for (const sp of Object.keys(NOME))
  for (const quem of ['org', 'membro', 'visitante'])
    test(`${NOME[sp]}, ${quem}: abre no esporte do jogo pela aba Regras e pelo placar`, async ({ page }) => {
      await abre(page, quem, dados(sp));
      for (const p of ['regras', 'placar']) {
        await passo(page, p);
        await abreComo(page);
        await confere(page, sp);
        await sheet(page).getByRole('button', { name: 'Fechar' }).click();
        await expect(sheet(page)).toBeHidden();
        await expect(page.locator(`.steps [data-act="step:${p}"]`)).toHaveClass(/on/); // volta pra onde estava
      }
    });

test('tem as partes da página, com a resposta antes da explicação', async ({ page }) => {
  await abre(page, 'membro', dados('volei'));
  await passo(page, 'regras');
  await abreComo(page);
  for (const [sp, dono] of [['volei', 'De quem é o ponto?'], ['futebol', 'De quem é a bola?'], ['basquete', 'De quem é a bola?'], ['futevolei', 'De quem é o ponto?']]) {
    await sheet(page).locator(`[data-act="como:${sp}"]`).click();
    await confere(page, sp);
    for (const h of [dono, 'Como conta ponto', 'O que é falta', 'Regras da casa', 'E a falta do ranking?'])
      await expect(sheet(page).getByRole('heading', { name: h })).toHaveCount(1);
    await expect(sheet(page).locator('.pena')).toContainText('Depois da falta:');
  }
  await sheet(page).locator('[data-act="como:volei"]').click();
  await expect(sheet(page).locator('.lances li').first().locator('b')).toHaveText('Ponto nosso.');
  await expect(sheet(page)).toContainText('quem confirmou e não apareceu');
});

test('ler outro esporte não troca o esporte do jogo nem grava', async ({ page }) => {
  await abre(page, 'org', dados('basquete'));
  await passo(page, 'regras');
  await page.evaluate(() => { QF_CLOUD.calls.length = 0; });
  await abreComo(page);
  await sheet(page).getByRole('button', { name: 'Futebol' }).click();
  await confere(page, 'futebol');
  expect(await page.evaluate(() => QF_CLOUD.calls)).toEqual([]);
  await page.goBack(); // o Voltar do celular fecha só a página
  await expect(sheet(page)).toBeHidden();
  await expect(page.locator('#view')).toContainText('Regras do basquete');
  await expect(page.locator('body')).toHaveAttribute('data-sp', 'basquete');
});

test('regras da casa: só as do esporte, com o aviso, e o texto não vira código', async ({ page }) => {
  const ruim = '<img src=x onerror="window.__rodou=1">';
  await abre(page, 'membro', dados('futebol', { house: { futebol: ['Lateral com o pé', ruim], volei: ['Saque por baixo liberado'], basquete: 'texto solto' } }));
  await passo(page, 'regras');
  await abreComo(page);
  await expect(sheet(page)).toContainText('O que o grupo combinou vale mais.');
  await expect(sheet(page)).toContainText('Lateral com o pé');
  await expect(sheet(page)).toContainText(ruim);
  await expect(sheet(page)).not.toContainText('Saque por baixo liberado');
  await expect(sheet(page).locator('img')).toHaveCount(0);
  expect(await page.evaluate(() => window.__rodou)).toBeUndefined();
  await sheet(page).getByRole('button', { name: 'Basquete' }).click(); // valor estragado no banco não trava a página
  await expect(sheet(page)).toContainText('O grupo ainda não combinou nenhuma.');
});

test('sem conta: a regra da casa escrita em Regras aparece na página', async ({ page }) => {
  await page.route('**/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.QF_FIREBASE=null' }));
  await page.route('https://www.gstatic.com/**', r => r.abort());
  await page.goto('/');
  await page.locator('[data-act="demo"]').first().click();
  await page.locator('[data-act="demook"]').click();
  await page.locator('[data-act="tab:agenda"]').click();
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  await passo(page, 'regras');
  await page.locator('#hf-t').fill('Quem erra o saque busca a bola');
  await page.getByRole('button', { name: 'Adicionar' }).click();
  await abreComo(page);
  await expect(sheet(page)).toContainText('Veja as regras da casa no fim.');
  await expect(sheet(page).getByText('Quem erra o saque busca a bola')).toBeVisible();
  await expect(sheet(page)).not.toContainText('ainda não combinou nenhuma');
});

for (const tema of ['light', 'dark'])
  test(`celular, tema ${tema}: cabe na tela`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
    await abre(page, 'membro', dados('volei', { house: { volei: ['Saque por baixo liberado'] } }));
    await passo(page, 'placar');
    await abreComo(page);
    await expect(sheet(page)).toHaveScreenshot(`como-se-joga-${tema}.png`);
    for (const largura of [375, 320])
      for (const sp of Object.keys(NOME)) {
        await page.setViewportSize({ width: largura, height: 812 });
        await sheet(page).locator(`[data-act="como:${sp}"]`).click();
        expect(await sheet(page).locator('> div').evaluate(d => d.scrollWidth - d.clientWidth)).toBe(0);
      }
  });

test('sem internet: abre com o app guardado no celular', async ({ page, context }) => {
  // sem page.route: ele não vê o que o service worker busca. Sem conta, o exemplo do app já serve
  await page.goto('/');
  await page.evaluate(async () => { await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })); });
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await page.locator('[data-act="demo"]').first().click();
  await page.locator('[data-act="demook"]').click();
  await page.locator('[data-act="tab:agenda"]').click();
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  await passo(page, 'regras');
  await abreComo(page);
  await confere(page, 'volei');
});
