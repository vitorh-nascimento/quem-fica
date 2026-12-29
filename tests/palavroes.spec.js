// Filtro de palavrões (web/palavroes.js): o que barra, o que passa e o aviso em cada campo.
const { test, expect } = require('@playwright/test');
const fs = require('node:fs');

const QUINTA = new Date('2026-12-10T10:00:00');
const AVISO = 'Troque essa palavra: o Quem Fica é pra todas as idades.';
const FEIO = 'P0rrra';

/* ---------- a função, sem navegador ---------- */
const window = {};
new Function('window', fs.readFileSync('web/palavroes.js', 'utf8'))(window);
const barradas = l => l.filter(t => window.QF_PALAVRAO(t));

test('filtro: barra palavrões e disfarces simples', () => {
  const l = ['porra', 'Time do caralho', 'filho da puta', 'putas', 'cu', 'FDP',
    'PORRA', 'pÓrra', 'Cuzão', 'CUZAO',                             // maiúsculas e acentos
    'puuuta', 'porrrrra', 'merdaaa', 'cuu',                         // letras repetidas
    'p u t a', 'a p u t a', 'p.u.t.a', 'p-u-t-a', 'p_u_t_a', 'pu-ta', 'f d p', 'pp uu tt aa', 'C.U.', // letras separadas
    'p0rra', 'put4', 'm3rd4', 'cara1ho', 'b0s7a', 'v14do', 'put@', 'bo$ta', 'puta10', '10puta', // números e símbolos no lugar de letras
    'puta!', '(puta)', 'bora!puta', 'puta,merda', 'pu\u200Bta', 'ｐｕｔａ', 'pica', 'pica grossa'];
  expect(barradas(l)).toEqual(l);
});

test('filtro: nomes e palavras comuns passam', () => {
  const l = ['', '   ', 'computador', 'disputa', 'Disputa de quinta', 'c o m p u t a d o r', 'D I S P U T A', 'F O C U S', 'reputação', 'deputado',
    'Pinto', 'João Pinto', 'Rola', 'Rolando', 'pica-pau', 'Pica-Pau', 'Pica Pau', 'pica-paus', 'picapau', 'Pau Brasil', 'Peru', 'Picanha', 'Picos', 'Picasso',
    'Cunha', 'Cuca', 'Cuiabá', 'Curi', 'Cubatão', 'Coco', 'Cocó', 'Cacá', 'Cacau', 'Ponta Porã', 'Níger', 'Nigéria', 'Icaraí', 'Viaduto', 'Veado',
    'Vitão', 'Zé', 'Bia', 'Ana', 'Caio', 'Paula', 'Merlin', 'Fabiana', 'Tito', 'Bruno', 'Gustavo', 'Felipe', 'Dick', 'Vadinho', 'Cornélio', 'Escócia', 'Bosque',
    'Vôlei de terça', 'Quadra 3 e 4', 'Time A e B', '1 x 1', '5x5', 'Sub-20', '4 de 10', '50', '7374', 'Quadra da praça', 'Praia do Meio', 'Porradinha',
    'saque por baixo liberado', 'Não vale chutar com raiva!', 'Quem perde a bola, busca', 'Levantador', 'Goleiro', 'Coringa', '1º tempo: 10 min', 'A.B.C.'];
  expect(barradas(l)).toEqual([]);
});

test('filtro: as sugestões e os exemplos do próprio app passam', () => {
  const textos = [...fs.readFileSync('web/app.js', 'utf8').matchAll(/'([^'\n]*)'|"([^"\n]*)"/g)].map(m => m[1] ?? m[2]);
  expect(textos.length).toBeGreaterThan(500);
  expect(barradas(textos)).toEqual([]);
});

/* ---------- o aviso na tela ---------- */
const sheet = page => page.locator('#sheet');
const act = (page, a) => page.locator(`[data-act="${a}"]`).first();
const state = page => page.evaluate(() => JSON.parse(localStorage.getItem('quemfica.v1')));
const calls = page => page.evaluate(() => QF_CLOUD.calls);

async function barrou(page, campo, texto = FEIO) {
  const i = page.locator(campo);
  await expect(page.locator('.erro').filter({ hasText: AVISO })).toHaveCount(1);
  await expect(page.locator(campo + '-feio')).toBeInViewport();
  await expect(i).toBeFocused();
  await expect(i).toHaveValue(texto);
  await expect(i).toHaveAttribute('aria-invalid', 'true');
  await expect(i).toHaveCSS('outline-color', 'rgb(194, 65, 12)');
  await expect(page.locator(campo + '-feio')).toHaveCSS('color', 'rgb(194, 65, 12)');
  await expect(i).toHaveAccessibleDescription(AVISO);
}
/* escreve o palavrão, tenta salvar, confere o aviso e troca pelo texto bom (o aviso some) */
async function tenta(page, campo, botao, bom) {
  await page.locator(campo).fill(FEIO);
  await botao.click();
  await barrou(page, campo);
  await page.locator(campo).fill(bom);
  await expect(page.locator(campo + '-feio')).toHaveCount(0);
  await expect(page.locator(campo)).not.toHaveAttribute('aria-invalid');
}

async function semConta(page) {
  await page.route('**/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.QF_FIREBASE=null' }));
  await page.route('https://www.gstatic.com/**', r => r.abort());
  await page.clock.setFixedTime(QUINTA);
  await page.goto('/');
  await act(page, 'tab:galera').click();
  await act(page, 'grpseg:ajustes').click();
  await act(page, 'demo').click();
  await act(page, 'demook').click();
  await act(page, 'tab:agenda').click();
}

test('jogo: nome e local barram ao criar e ao editar', async ({ page }) => {
  await semConta(page);
  await page.getByRole('button', { name: '+ Novo jogo' }).click();
  const criar = page.getByRole('button', { name: 'Criar jogo' });
  await tenta(page, '#ef-n', criar, 'Vôlei de quinta');
  await tenta(page, '#ef-loc', criar, 'Quadra da praça');
  expect((await state(page)).evs).toHaveLength(1);
  await criar.click();
  await expect(page.locator('.ecard')).toContainText('Vôlei de quinta');

  await page.getByRole('button', { name: 'Editar jogo' }).click();
  const salvar = sheet(page).getByRole('button', { name: 'Salvar' });
  await tenta(page, '#ef-n', salvar, 'Vôlei do Pinto');
  await tenta(page, '#ef-loc', salvar, 'Rua do Pica-Pau');
  expect((await state(page)).evs[1].n).toBe('Vôlei de quinta');
  await salvar.click();
  await expect(page.locator('.ecard')).toContainText('Vôlei do Pinto');
  expect((await state(page)).evs[1].loc).toBe('Rua do Pica-Pau');
});

test('convidado: barra em Marcar presença e no jogo ao vivo', async ({ page }) => {
  await semConta(page);
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  await page.getByRole('button', { name: 'Marcar presença' }).click();
  const add = sheet(page).getByRole('button', { name: 'Adicionar convidado' });
  await tenta(page, '#vf-n', add, 'Rola');
  expect((await state(page)).players).toHaveLength(6);
  await add.click();
  await expect(sheet(page).getByRole('button', { name: /Rola/ }).first()).toBeVisible();
  await sheet(page).getByRole('button', { name: 'Pronto' }).click();

  await act(page, 'step:presenca').click();
  await page.getByRole('button', { name: 'Fazer a chamada e começar o jogo' }).click();
  await sheet(page).getByRole('button', { name: /^Começar com/ }).click();
  await page.locator('summary', { hasText: 'Chegou mais alguém?' }).click();
  await page.getByRole('button', { name: '+ Convidado (não é do grupo)' }).click();
  const ok = sheet(page).getByRole('button', { name: 'Adicionar' });
  await tenta(page, '#gst-n', ok, 'Pinto');
  expect((await state(page)).players).toHaveLength(7);
  await ok.click();
  expect((await state(page)).players.map(p => p.n)).toContain('Pinto');
});

test('jogador: nome e posição barram, mesmo com o esporte escondido', async ({ page }) => {
  await semConta(page);
  await act(page, 'tab:galera').click();
  await act(page, 'grpseg:pessoas').click();
  await act(page, 'newp').click();
  const add = sheet(page).getByRole('button', { name: 'Adicionar' });
  await tenta(page, '#pf-n', add, 'Zeca');

  await act(page, 'pfsp:futebol').click();
  await page.locator('#pf-p-futebol').fill(FEIO);
  await act(page, 'pfsp:volei').click();
  await expect(page.locator('#pf-p-futebol')).toBeHidden();
  await add.click();
  await barrou(page, '#pf-p-futebol'); // abriu o futebol sozinho
  expect((await state(page)).players).toHaveLength(6);
  await page.locator('#pf-p-futebol').fill('Goleiro');
  await add.click();
  expect((await state(page)).players.find(p => p.n === 'Zeca').esp.futebol.p).toBe('Goleiro');
});

test('regras da casa: barra e mantém o texto', async ({ page }) => {
  await semConta(page);
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  await act(page, 'step:regras').click();
  const add = page.locator('#hf').getByRole('button', { name: 'Adicionar' });
  await tenta(page, '#hf-t', add, 'Sem disputa de bola na rede');
  expect(Object.values((await state(page)).house).flat()).toEqual([]);
  await add.click();
  await expect(page.locator('.house')).toContainText('Sem disputa de bola na rede');
});

test('nome já salvo fica como está; o app pede a troca na próxima edição', async ({ page }) => {
  await semConta(page);
  // antes do app abrir: ao sair da página ele grava de novo o que tem na memória
  await page.addInitScript(() => { const s = JSON.parse(localStorage.getItem('quemfica.v1')); s.evs[0].n = 'Porra'; localStorage.setItem('quemfica.v1', JSON.stringify(s)); });
  await page.reload();
  await page.getByRole('button', { name: /Porra/ }).click();
  await page.getByRole('button', { name: 'Editar jogo' }).click();
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  await barrou(page, '#ef-n', 'Porra');
});

test('endereço: barra palavrão, mas deixa passar rua, lote e link do Maps', async ({ page }) => {
  await semConta(page);
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  await page.getByRole('button', { name: 'Editar jogo' }).click();
  const salvar = sheet(page).getByRole('button', { name: 'Salvar' }), end = async () => (await state(page)).evs[0].addr;
  await tenta(page, '#ef-addr', salvar, 'Rua do Pica-Pau, 45');
  expect(await end()).toBe('');
  const ruim = 'https://maps.app.goo.gl/AbC123 porra'; // o link não esconde o texto em volta
  await page.locator('#ef-addr').fill(ruim);
  await salvar.click();
  await barrou(page, '#ef-addr', ruim);
  await sheet(page).getByRole('button', { name: 'Cancelar' }).click();
  for (const bom of ['Rua do Pica-Pau, 45', 'Av. Pica Pau Amarelo', 'Rua Pinto Bandeira, 10', 'Rua Cuiabá, 5', 'Rua Curuzu, 1200', 'Rua Ponta Porã, 33', 'R. Crl. João Melo, 8',
    'SQN 210 Bloco C Apto 4', 'QNP 1 Conj. C Casa 4', 'Quadra P1-C4', 'Rua P, 1, C 4', 'Quadra F, Lote D', 'Rua C, 5, U 3', 'Rua dos Viadutos, s/n', '-3.7319, -38.5267', 'J5X8+3C Fortaleza',
    'https://maps.app.goo.gl/cu', 'Rua Pinto, 3 https://maps.app.goo.gl/x-puta-9', 'https://www.google.com/maps/place/Pica/@-3.7,-38.5,17z', 'https://waze.com/ul/h7pkmqxxbu']) {
    await page.getByRole('button', { name: 'Editar jogo' }).click();
    await page.locator('#ef-addr').fill(bom);
    await salvar.click();
    await expect(sheet(page)).not.toHaveClass(/on/);
    expect(await end()).toBe(bom);
  }
});

test('sem o palavroes.js, o app salva normalmente', async ({ page }) => {
  await page.route('**/palavroes.js', r => r.abort());
  await semConta(page);
  await page.getByRole('button', { name: '+ Novo jogo' }).click();
  await page.locator('#ef-n').fill('Vôlei de quinta');
  await page.getByRole('button', { name: 'Criar jogo' }).click();
  await expect(page.locator('.ecard')).toContainText('Vôlei de quinta');
});

test('sem internet: o arquivo do filtro está na lista do cache', () => {
  expect(fs.readFileSync('web/sw.js', 'utf8')).toContain("'/palavroes.js'");
});

/* ---------- com conta: QF_CLOUD falso, cada gravação fica em calls ---------- */
const nuvem = (status, visita, nome) => `
const C = window.QF_CLOUD = { on: true, status: '${status}', error: '', calls: [], gid: 'g1', grupos: ['g1'], nomes: { g1: 'Vôlei da firma' },
  invite: ${['invite', 'signedOut'].includes(status) ? "{ token: 'x', gid: 'g1', nome: 'Vôlei da firma' }" : 'null'},
  user: ${status === 'signedOut' ? 'null' : `{ uid: 'u-eu', nome: '${nome}', email: '', foto: '' }`},
  group: { nome: 'Vôlei da firma', dono: 'u-org', admins: ['u-org'], membros: ['u-org', 'u-eu'], convite: 'x', marcador: null,
    perfis: { 'u-org': { nome: 'Org', pid: 1 }, 'u-eu': { nome: 'Bia', pid: 2, visitante: ${!!visita} } } },
  core: { players: [{ id: 1, n: 'Org', l: 3, p: '', furos: 0 }, { id: 2, n: 'Bia', l: 3, p: '', furos: 0 }], nid: 3, dia: '2026-12-10',
    evs: [{ id: 'e1', n: 'Racha', sp: 'volei', rep: true, dow: 4, date: '', t: '19:00', f: '21:00', loc: 'Quadra', addr: '', vagas: 0, pay: 'free', val: 0, mval: 0, prazo: 6, min: 4, paid: {} }] },
  dias: {}, presencas: {}, isAdmin: () => false, isOwner: () => false, isVisitor: () => ${!!visita}, myGame: () => ${visita ? "'e1'" : 'null'}, myPid: () => 2,
  inviteUrl: () => '', mark() {}, push() {}, pres() {}, listGroups: async () => [], signIn() {} };
for (const n of ['signInAnon', 'join', 'createGroup', 'setNick', 'setEsp', 'addEvent'])
  C[n] = (...a) => { C.calls.push([n, ...JSON.parse(JSON.stringify(a))]); return Promise.resolve(); };
setTimeout(() => window.dispatchEvent(new CustomEvent('qfcloud', { detail: { type: '${status === 'ready' ? 'data' : 'status'}' } })));
`;
async function comConta(page, status, url = '/', visita = false, nome = 'Bia') {
  await page.route('**/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.QF_FIREBASE={}' }));
  await page.route('**/cloud.js', r => r.fulfill({ contentType: 'text/javascript', body: nuvem(status, visita, nome) }));
  await page.route('https://www.gstatic.com/**', r => r.abort());
  await page.clock.setFixedTime(QUINTA);
  await page.goto(url);
}

test('convite: "só com meu nome" barra', async ({ page }) => {
  await comConta(page, 'signedOut', '/?c=x&j=e1');
  await page.getByRole('checkbox').check();
  const ok = page.getByRole('button', { name: 'Confirmar só com meu nome' });
  await ok.click(); // vazio: o aviso antigo não fica junto do novo
  await expect(page.locator('#an-e')).not.toBeEmpty();
  await tenta(page, '#an-n', ok, 'Zé');
  await expect(page.locator('#an-e')).toBeEmpty();
  expect(await calls(page)).toEqual([]);
  await ok.click();
  expect((await calls(page))[0].slice(0, 2)).toEqual(['signInAnon', { nome: 'Zé', jogo: 'e1', d: '2026-12-10' }]);
});

for (const [url, botao] of [['/?c=x', 'Entrar no grupo'], ['/?c=x&j=e1', 'Entrar só neste jogo'], ['/?c=x&j=e1', 'Entrar no grupo todo']])
  test(`convite com conta: ${botao} barra o nome`, async ({ page }) => {
    await comConta(page, 'invite', url);
    const ok = page.getByRole('button', { name: botao, exact: true });
    await tenta(page, '#vn', ok, 'Bia Pinto');
    await expect(ok).toBeEnabled();
    expect(await calls(page)).toEqual([]);
    await ok.click();
    expect((await calls(page))[0]).toMatchObject(['join', { nome: 'Bia Pinto' }]);
  });

test('nome comprido cortado pelo app não vira palavrão', async ({ page }) => {
  await comConta(page, 'invite', '/?c=x', false, 'Pedro Henrique Santos Cunha');
  await expect(page.locator('#vn')).toHaveValue('Pedro Henrique Santos Cu'); // 24 letras
  await page.getByRole('button', { name: 'Entrar no grupo' }).click();
  expect(await calls(page)).toEqual([['join', { nome: 'Pedro Henrique Santos Cu' }]]);
});

test('jogador já salvo com o nome cortado pode ser editado; nome curto continua barrado', async ({ page }) => {
  await semConta(page);
  await page.addInitScript(() => { const s = JSON.parse(localStorage.getItem('quemfica.v1')); s.players[0].n = 'Pedro Henrique Santos Cu'; localStorage.setItem('quemfica.v1', JSON.stringify(s)); });
  await page.reload();
  await act(page, 'tab:galera').click();
  await act(page, 'grpseg:pessoas').click();
  const id = (await state(page)).players[0].id, salvar = sheet(page).getByRole('button', { name: 'Salvar' });
  await act(page, 'editp:' + id).click();
  await page.locator('#pf-p-volei').fill('Levantador');
  await salvar.click();
  expect((await state(page)).players[0].esp.volei.p).toBe('Levantador');
  await act(page, 'editp:' + id).click();
  await page.locator('#pf-n').fill('Ana Cu');
  await salvar.click();
  await barrou(page, '#pf-n', 'Ana Cu');
});

test('criar grupo: barra o nome', async ({ page }) => {
  await comConta(page, 'noGroup');
  await page.evaluate(() => sessionStorage.setItem('quemfica.conta', '1')); // pediu pra criar um grupo
  await page.reload();
  const ok = page.getByRole('button', { name: 'Criar grupo' });
  await tenta(page, '#gf-n', ok, 'Vôlei da firma');
  expect(await calls(page)).toEqual([]);
  await ok.click();
  expect((await calls(page))[0].slice(0, 2)).toEqual(['createGroup', 'Vôlei da firma']);
});

test('membro: apelido, posição e jogo novo barram', async ({ page }) => {
  await comConta(page, 'ready');
  await act(page, 'tab:galera').click();
  await act(page, 'grpseg:ajustes').click();
  const salvar = sheet(page).getByRole('button', { name: 'Salvar' });
  await page.getByRole('button', { name: /Meu perfil/ }).click();
  await tenta(page, '#pf-p-volei', salvar, 'Levantadora');
  await salvar.click();
  expect(await calls(page)).toMatchObject([['setEsp', { volei: { p: 'Levantadora' } }]]);

  await act(page, 'nick').click();
  await tenta(page, '#nk-n', salvar, 'Bibi');
  expect(await calls(page)).toHaveLength(1);
  await salvar.click();
  expect((await calls(page))[1]).toEqual(['setNick', 'Bibi']);

  await act(page, 'tab:agenda').click();
  await page.getByRole('button', { name: '+ Novo jogo' }).click();
  const criar = page.getByRole('button', { name: 'Criar jogo' });
  await tenta(page, '#ef-n', criar, 'Racha da Bia');
  expect(await calls(page)).toHaveLength(2);
  await criar.click();
  expect((await calls(page))[2]).toMatchObject(['addEvent', { n: 'Racha da Bia' }]);
});

test('visitante: Meu nome barra', async ({ page }) => {
  await comConta(page, 'ready', '/', true);
  await act(page, 'nick').click();
  await tenta(page, '#nk-n', sheet(page).getByRole('button', { name: 'Salvar' }), 'Bibi');
  expect(await calls(page)).toEqual([]);
});

test('Pix: nome e cidade barram; a chave não passa pelo filtro, e jogo sem custo não trava', async ({ page }) => {
  await semConta(page);
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  await page.getByRole('button', { name: 'Editar jogo' }).click();
  const salvar = sheet(page).getByRole('button', { name: 'Salvar' }), ev = async () => (await state(page)).evs[0];
  await page.locator('#ef-pay').selectOption('per');
  await page.locator('#ef-pix').fill('puta@exemplo.com');
  await page.locator('#ef-pixc').fill('Ponta Porã');
  await tenta(page, '#ef-pixn', salvar, 'João Pinto do Rego Cunha');
  await tenta(page, '#ef-pixc', salvar, 'Cubatão');
  await salvar.click();
  expect(await ev()).toMatchObject({ pix: 'puta@exemplo.com', pixn: 'João Pinto do Rego Cunha', pixc: 'Cubatão' });

  await page.getByRole('button', { name: 'Editar jogo' }).click();
  await page.locator('#ef-pixn').fill(FEIO);
  await salvar.click();
  await barrou(page, '#ef-pixn');
  await page.locator('#ef-pay').selectOption('free'); // esconde os campos, e o aviso vai junto
  await expect(page.locator('#ef-pixn-feio')).toBeHidden();
  await salvar.click();
  await expect(sheet(page)).toBeHidden();
  expect(await ev()).toMatchObject({ pay: 'free', pix: '', pixn: '', pixc: '' });
});
