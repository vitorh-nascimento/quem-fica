// Modo grupo sem Firebase: troca o cloud.js por um QF_CLOUD falso (sem conta real, sem emulador)
// e confere o que quem só joga vê e o que o app manda gravar.
const { test, expect } = require('@playwright/test');
const fs = require('node:fs');

const TERMOS = /QF_TERMOS='([\d-]+)'/.exec(fs.readFileSync('web/app.js', 'utf8'))[1]; // versão atual dos termos
const QUINTA = new Date('2026-12-10T10:00:00');
const jog = (id, n) => ({ id, n, l: 3, p: '', g: '', fx: false, mensal: false, mok: true, furos: 0 });
const jogo = (id, n, dow, by) => ({ id, n, sp: 'volei', rep: true, dow, date: '', t: '19:00', f: '21:00', loc: 'Quadra', addr: '', vagas: 0, pay: 'free', val: 0, mval: 0, prazo: 6, min: 4, paid: {}, ...(by ? { by } : {}) });
const DADOS = {
  players: [jog(1, 'Org'), jog(2, 'Bia')], nid: 3, dia: '2026-12-10',
  evs: [jogo('emeu', 'Racha da Bia', 4, 'u-eu'), jogo('eorg', 'Vôlei do Org', 6)],
};

/* QF_CLOUD falso: grupo pronto, eu = Bia (u-eu, jogador 2). window.QF_ADMIN = true vira organizador.
   Cada gravação fica em QF_CLOUD.calls pra conferir. */
const FAKE = dados => `
const adm = !!window.QF_ADMIN;
const C = window.QF_CLOUD = {
  on: true, status: 'ready', gid: 'g1', error: '', calls: [], grupos: ['g1'], nomes: { g1: 'Vôlei da firma' },
  user: { uid: 'u-eu', nome: 'Bia', email: '', foto: '' },
  group: { nome: 'Vôlei da firma', dono: 'u-org', admins: adm ? ['u-org', 'u-eu'] : ['u-org'], membros: ['u-org', 'u-eu'],
    perfis: { 'u-org': { nome: 'Org', pid: 1 }, 'u-eu': { nome: 'Bia', pid: 2 } }, convite: 'x', marcador: null },
  core: ${JSON.stringify(dados)}, dias: {}, presencas: { 'emeu@2026-12-10': { 2: { s: 'vai', at: 1 } }, 'eorg@2026-12-12': { 1: { s: 'vai', at: 1 } } },
  isAdmin: () => adm, isOwner: () => false, isVisitor: () => false, myGame: () => null, myPid: () => 2,
  inviteUrl: () => 'https://exemplo/?c=x', mark() {}, push() {}, pres() {}, listGroups: async () => [],
};
for (const n of ['pres', 'setEsp', 'saveEv', 'dropPres', 'addEvent', 'setNick', 'pickPid', 'takeScore', 'addMe'])
  C[n] = (...a) => { C.calls.push([n, ...JSON.parse(JSON.stringify(a))]); return Promise.resolve(); };
setTimeout(() => window.dispatchEvent(new CustomEvent('qfcloud', { detail: { type: 'data' } })));
`;

async function abre(page, admin = false, dados = DADOS, extra = '') {
  await page.route('**/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.QF_FIREBASE={};window.QF_ADMIN=${admin}` }));
  await page.route('**/cloud.js', r => r.fulfill({ contentType: 'text/javascript', body: FAKE(dados) + extra }));
  await page.route('https://www.gstatic.com/**', r => r.abort());
  await page.clock.setFixedTime(QUINTA);
  await page.goto('/');
  await expect(page.locator('.ecard')).toHaveCount(dados.evs.length);
}
const calls = (page, n) => page.evaluate(n => QF_CLOUD.calls.filter(c => c[0] === n), n);
const sheet = page => page.locator('#sheet');

test('membro: Meu perfil salva chamando setEsp', async ({ page }) => {
  await abre(page);
  await page.locator('[data-act="tab:galera"]').click();
  await page.locator('[data-act="grpseg:ajustes"]').click();
  await page.getByRole('button', { name: /Meu perfil/ }).click();
  await page.locator('#pf-p-volei').fill('Levantadora');
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(page.locator('#view .note')).toContainText('Pronto, seu perfil foi salvo.');
  const [c] = await calls(page, 'setEsp');
  expect(c[1].volei.p).toBe('Levantadora');
});

test('membro: não vê botões de organizador; Editar/Cancelar só no jogo que criou', async ({ page }) => {
  await abre(page);
  await expect(page.getByRole('button', { name: '+ Novo jogo' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Marcar por alguém' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Convidar a galera' })).toHaveCount(0);

  await page.getByRole('button', { name: /Vôlei do Org/ }).click();
  for (const b of ['Editar jogo', 'Cancelar jogo', 'Excluir este jogo']) await expect(page.getByRole('button', { name: b })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Fazer a chamada e começar o jogo' })).toBeHidden();
  await page.getByRole('button', { name: '← Jogos' }).click();

  await page.getByRole('button', { name: /Racha da Bia/ }).click();
  await expect(page.getByRole('button', { name: 'Editar jogo' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cancelar jogo' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Fazer a chamada e começar o jogo' })).toBeHidden();
  await expect(page).toHaveScreenshot('membro-meu-jogo.png');
});

test('membro: edita, cancela e exclui o próprio jogo gravando só ele', async ({ page }) => {
  await abre(page);
  await page.getByRole('button', { name: /Racha da Bia/ }).click();

  // mudar nome e horário: mesma ocorrência, confirmações ficam
  await page.getByRole('button', { name: 'Editar jogo' }).click();
  await expect(page.locator('#ef-n')).toHaveValue('Racha da Bia');
  await expect(sheet(page)).toContainText('Se mudar o dia, as confirmações começam do zero');
  await page.locator('#ef-n').fill('Racha novo');
  await page.locator('#ef-t').selectOption('20:00');
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  let [c] = await calls(page, 'saveEv');
  expect(c[1]).toBe('emeu');
  expect(c[2]).toMatchObject({ id: 'emeu', n: 'Racha novo', t: '20:00', by: 'u-eu' });
  expect(c[3]).toEqual([]);
  // mesma lista de campos que firestore.rules (mexeMeuJogo) aceita
  const CAMPOS = ['id', 'n', 'sp', 'rep', 'dow', 'date', 't', 'f', 'loc', 'addr', 'vagas', 'pay', 'val', 'mval', 'prazo', 'min', 'paid', 'by', 'cx', 'pix', 'pixn', 'pixc'];
  expect(Object.keys(c[2]).filter(k => !CAMPOS.includes(k) && !['conf', 'wait', 'no'].includes(k))).toEqual([]); // conf/wait/no: calculados, o saveEv tira
  await expect(page.locator('.ecard')).toContainText('1 confirmados');

  // cancelar a semana: grava o jogo com cx
  await page.getByRole('button', { name: 'Cancelar jogo' }).click();
  await sheet(page).getByRole('button', { name: 'Cancelar só o de 10/12' }).click();
  await sheet(page).getByRole('button', { name: 'Fechar' }).click();
  c = (await calls(page, 'saveEv'))[1];
  expect(c[2].cx).toEqual(['2026-12-10']);
  await page.getByRole('button', { name: 'Desfazer cancelamento' }).click();

  // mudar o dia: confirmações da ocorrência antiga são apagadas junto
  await page.getByRole('button', { name: 'Editar jogo' }).click();
  await page.locator('#ef-dow').selectOption('5');
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  c = (await calls(page, 'saveEv')).pop();
  expect(c[2].dow).toBe(5);
  expect(c[3]).toEqual(['emeu@2026-12-10']);
  await expect(page.locator('.ecard')).toContainText('0 confirmados');

  // excluir: jogo some e presenças vão junto
  await page.locator('details.more summary').click();
  await page.getByRole('button', { name: 'Excluir este jogo' }).click();
  await sheet(page).getByRole('button', { name: 'Excluir' }).click();
  c = (await calls(page, 'saveEv')).pop();
  expect(c.slice(1)).toEqual(['emeu', null, []]);
  await expect(page.locator('.ecard')).toHaveCount(1);
  expect(await calls(page, 'dropPres')).toEqual([]);
});

test('organizador: excluir jogo apaga as presenças na nuvem', async ({ page }) => {
  await abre(page, true);
  await page.getByRole('button', { name: /Vôlei do Org/ }).click();
  await page.locator('details.more summary').click();
  await page.getByRole('button', { name: 'Excluir este jogo' }).click();
  await sheet(page).getByRole('button', { name: 'Excluir' }).click();
  expect(await calls(page, 'dropPres')).toEqual([['dropPres', ['eorg@2026-12-12']]]);
  expect(await calls(page, 'saveEv')).toEqual([]);
});

// chave aleatória de exemplo (do manual do Pix), nunca uma chave real
const CHAVE = '123e4567-e12b-12d1-a456-426655440000';
test('membro: Pagar com Pix no jogo com custo e "Já paguei" grava na própria presença', async ({ page }) => {
  const pago = { pay: 'per', val: 12.5, pix: CHAVE, pixn: 'Bia Souza', pixc: 'São Paulo' };
  await abre(page, false, { ...DADOS, evs: [{ ...DADOS.evs[0], ...pago }, DADOS.evs[1]] });
  await page.getByRole('button', { name: /Racha da Bia/ }).click();
  await page.getByRole('button', { name: 'Pagar com Pix' }).click();
  await expect(sheet(page)).toContainText('R$ 12,50');
  await expect(sheet(page)).toContainText('Chave: aleatória, final 0000');
  await expect(sheet(page)).toContainText('confira no banco: o nome Bia Souza e o valor R$ 12,50');
  await expect(page.locator('#pixcode')).toBeHidden(); // a chave inteira só aparece se a pessoa pedir
  const code = await page.locator('#pixcode').inputValue();
  expect(code).toBe('00020126580014br.gov.bcb.pix0136' + CHAVE + '520400005303986540512.505802BR5909Bia Souza6009Sao Paulo62070503***6304'
    + await page.evaluate(c => crc16(c), code.slice(0, -4)));
  await expect(page).toHaveScreenshot('pix.png');

  await sheet(page).getByRole('button', { name: 'Já paguei' }).click();
  expect(await calls(page, 'pres')).toEqual([['pres', 'emeu@2026-12-10', 2, { s: 'vai', at: 1, pg: 1 }]]);
  await expect(page.locator('.pchip')).toHaveText('Avisou que pagou');
});

for (const tema of ['light', 'dark'])
  test(`Pix: copia o código inteiro; se não der, mostra ele (${tema})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.COPIOU = t; return window.FALHA ? Promise.reject(new Error('não')) : Promise.resolve(); } } }));
    await abre(page, false, { ...DADOS, evs: [{ ...DADOS.evs[0], pay: 'per', val: 12.5, pix: '12345678909', pixn: 'Bia Souza', pixc: 'São Paulo' }] });
    await page.getByRole('button', { name: /Racha da Bia/ }).click();
    await page.getByRole('button', { name: 'Pagar com Pix' }).click();
    await expect(sheet(page)).toContainText('Chave: ***.***.789-**');
    await page.evaluate(() => { window.FALHA = true; });
    await page.getByRole('button', { name: 'Copiar Pix' }).click();
    await expect(sheet(page).getByRole('alert')).toHaveText('Não deu pra copiar. Selecione o código abaixo e copie.');
    await expect(page.locator('#pixcode')).toBeVisible();
    await expect(page.locator('#pixcode')).toBeFocused();
    await expect(page).toHaveScreenshot(`pix-sem-copiar-${tema}.png`);
    await page.evaluate(() => { window.FALHA = false; });
    await page.getByRole('button', { name: 'Copiar Pix' }).click();
    await expect(page.locator('[data-act="pixcopy"]')).toHaveText('Copiado ✓');
    await expect(page.locator('#pix-e')).toBeEmpty();
    expect(await page.evaluate(() => COPIOU)).toContain('011112345678909');
  });

/* convite sem conta: começa deslogado no link do jogo; signInAnon vira visitante "Zé" (u-ze, jogador 3) daquele jogo */
const ANON = `
const C = window.QF_CLOUD = {
  on: true, status: 'signedOut', error: '', calls: [], invite: { token: 'x', gid: 'g1', nome: 'Vôlei da firma' },
  isAdmin: () => false, isOwner: () => false, isVisitor: () => !!C.user, myGame: () => 'emeu', myPid: () => C.user ? 3 : null,
  inviteUrl: () => '', mark() {}, push() {}, pres(...a) { C.calls.push(['pres', ...a]); }, signIn() {},
};
C.signInAnon = o => {
  C.calls.push(['signInAnon', o]);
  C.user = { uid: 'u-ze', nome: o.nome, email: '', foto: '', semConta: true };
  const d = ${JSON.stringify(DADOS)};
  d.players.push({ id: 3, n: o.nome, l: 3, p: '', g: '', fx: false, mensal: false, mok: true, furos: 0, v: true, vev: 'emeu', d: o.d }); d.nid = 4;
  Object.assign(C, { status: 'ready', gid: 'g1', grupos: ['g1'], nomes: { g1: 'Vôlei da firma' }, core: d, dias: {}, presencas: {},
    group: { nome: 'Vôlei da firma', dono: 'u-org', admins: ['u-org'], membros: ['u-org', 'u-ze'], convite: 'x', marcador: null,
      perfis: { 'u-org': { nome: 'Org', pid: 1 }, 'u-ze': { nome: o.nome, pid: 3, visitante: true, jogo: 'emeu', semConta: true } } } });
  window.dispatchEvent(new CustomEvent('qfcloud', { detail: { type: 'data' } }));
};
setTimeout(() => window.dispatchEvent(new CustomEvent('qfcloud', { detail: { type: 'status' } })));
`;
async function abreConvite(page, url) {
  await page.route('**/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.QF_FIREBASE={}' }));
  await page.route('**/cloud.js', r => r.fulfill({ contentType: 'text/javascript', body: ANON }));
  await page.route('https://www.gstatic.com/**', r => r.abort());
  await page.clock.setFixedTime(QUINTA);
  await page.goto(url);
}

test('convite do jogo: confirma só com o nome, sem conta Google', async ({ page }) => {
  await abreConvite(page, '/?c=x&j=emeu');
  const btn = page.getByRole('button', { name: 'Confirmar só com meu nome' });
  await expect(btn).toBeVisible();
  await expect(page.getByRole('button', { name: /Entrar com Google/ })).toBeVisible();
  await expect(page).toHaveScreenshot('convite-sem-conta.png');

  await btn.click(); // sem nome: não entra
  await expect(page.locator('#an-e')).toHaveText('Escreva seu nome pra galera saber quem vai.');
  expect(await calls(page, 'signInAnon')).toEqual([]);

  await page.locator('#an-n').fill('  Zé  ');
  await page.getByRole('checkbox').check();
  await btn.click();
  expect(await calls(page, 'signInAnon')).toEqual([['signInAnon', { nome: 'Zé', jogo: 'emeu', d: '2026-12-10' }]]);
  await expect(page.getByRole('button', { name: 'Vou', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Não vou' })).toBeVisible();
  await expect(page.locator('.ecard')).toContainText('Racha da Bia');
  await expect(page.getByText('sem conta')).toHaveCount(0); // etiqueta é só pro organizador
  await expect(page).toHaveScreenshot('sem-conta-vou.png');
  await page.getByRole('button', { name: 'Vou', exact: true }).click();
  expect((await calls(page, 'pres'))[0].slice(1, 3)).toEqual(['emeu@2026-12-10', 3]);
});

/* abriu o app sem estar na conta e sem link de convite */
const FORA = `
const C = window.QF_CLOUD = { on: true, status: 'signedOut', error: '', calls: [], invite: null, user: null, group: null,
  isAdmin: () => false, isOwner: () => false, isVisitor: () => false, myGame: () => null, myPid: () => null, signIn() { C.calls.push(['signIn']); } };
setTimeout(() => window.dispatchEvent(new CustomEvent('qfcloud', { detail: { type: 'status' } })));
`;
test('deslogado: o Entrar aparece no cabeçalho, em Jogos e em Grupo', async ({ page }) => {
  await page.route('**/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.QF_FIREBASE={}' }));
  await page.route('**/cloud.js', r => r.fulfill({ contentType: 'text/javascript', body: FORA }));
  await page.clock.setFixedTime(QUINTA);
  await page.goto('/');
  const entrar = page.getByRole('button', { name: 'Entrar', exact: true }), google = page.getByRole('button', { name: 'Entrar com Google' });
  await expect(entrar).toBeVisible();
  await expect(google).toBeVisible(); // Agenda vazia
  await page.locator('[data-act="tab:galera"]').click();
  await entrar.click();
  await expect(entrar).toBeHidden();
  await page.getByRole('checkbox').check();
  await google.click();
  expect(await calls(page, 'signIn')).toEqual([['signIn']]);
  await page.getByRole('button', { name: 'Agora não' }).click();
  await expect(entrar).toBeVisible();
  // entrou na conta: some
  await page.evaluate(() => { QF_CLOUD.status = 'loading'; window.dispatchEvent(new CustomEvent('qfcloud', { detail: { type: 'status' } })); });
  await expect(entrar).toBeHidden();
});

/* visitante sem nome na lista ainda. auto = acabou de entrar pelo link (o cloud.js deixa autoAdd pronto) */
for (const livre of [false, true])
  test(`visitante entra na lista uma vez só, como visitante (${livre ? 'com' : 'sem'} nome livre)`, async ({ page }) => {
    const dados = { ...DADOS, players: livre ? DADOS.players : [DADOS.players[0]], evs: [DADOS.evs[0]] }, X = { v: true, vev: 'emeu', d: '2026-12-10' };
    const visita = auto => `C.isVisitor = () => true; C.myGame = () => 'emeu'; C.myPid = () => null; C.group.perfis['u-eu'] = { nome: 'Bia', pid: null, visitante: true, jogo: 'emeu' };${auto ? `C.autoAdd = ${JSON.stringify({ ...X, n: 'Bia' })};` : ''}`;
    await abre(page, false, dados, visita(true));
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('qfcloud', { detail: { type: 'data' } }))); // a nuvem avisa de novo antes de gravar
    expect(await calls(page, 'addMe')).toEqual([['addMe', { ...X, n: 'Bia' }]]);
    await expect(sheet(page)).toBeHidden(); // nem pergunta quem é
    if (livre) return;
    // a primeira tentativa falhou e a pessoa reabriu o app: entra agora, ainda como visitante
    await page.unroute('**/cloud.js');
    await abre(page, false, dados, visita(false));
    expect(await calls(page, 'addMe')).toEqual([['addMe', X]]);
  });
test('membro comum sem nome na lista continua entrando sozinho, sem marca de visitante', async ({ page }) => {
  await abre(page, false, { ...DADOS, players: [DADOS.players[0]] }, `C.myPid = () => null; C.group.perfis['u-eu'].pid = null;`);
  expect(await calls(page, 'addMe')).toEqual([['addMe']]);
});

test('convite do grupo todo (sem jogo) continua só com Google', async ({ page }) => {
  await abreConvite(page, '/?c=x');
  await expect(page.getByRole('button', { name: /Entrar com Google/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirmar só com meu nome' })).toHaveCount(0);
});

test('organizador vê "sem conta" em quem confirmou só com o nome', async ({ page }) => {
  const d = { ...DADOS, players: [...DADOS.players, { ...jog(3, 'Zé'), v: true, vev: 'eorg' }], nid: 4 };
  await page.addInitScript(() => {
    // o fake padrão não tem o Zé: acrescenta o perfil dele (sem conta) quando o QF_CLOUD aparecer
    let c; Object.defineProperty(window, 'QF_CLOUD', { configurable: true, get: () => c, set: v => {
      c = v; v.group.membros.push('u-ze'); v.group.perfis['u-ze'] = { nome: 'Zé', pid: 3, visitante: true, jogo: 'eorg', semConta: true };
      v.presencas['eorg@2026-12-12'][3] = { s: 'vai', at: 2 };
    } });
  });
  await abre(page, true, d);
  await page.getByRole('button', { name: /Vôlei do Org/ }).click();
  await expect(page.locator('.olist li', { hasText: 'Zé' })).toContainText('sem conta');
  await expect(page.locator('.olist li', { hasText: 'Org' })).not.toContainText('sem conta');
  await expect(page.locator('.olist').first()).toHaveScreenshot('sem-conta-org.png');
});

/* Novidades: o que este aparelho viu da última vez fica em quemfica.visto.<grupo> */
const visto = (page, v) => page.addInitScript(v => { if (!localStorage.getItem('quemfica.visto.g1')) localStorage.setItem('quemfica.visto.g1', JSON.stringify(v)); }, v);

test('novidades: jogo cancelado, vaga aberta e jogo novo aparecem uma vez', async ({ page }) => {
  // da última vez: Bia estava na espera do Racha da Bia e o jogo novo não existia
  await visto(page, { ids: ['emeu', 'eorg'], cx: [], w: ['emeu@2026-12-10'] });
  await abre(page, false, { ...DADOS, evs: [DADOS.evs[0], { ...DADOS.evs[1], cx: ['2026-12-12'] }, jogo('enovo', 'Futevôlei de domingo', 0, 'u-org')] });
  const nov = page.locator('.note.nov');
  await expect(nov).toContainText('Vôlei do Org de sábado, 12/12 foi cancelado.');
  await expect(nov).toContainText('Abriu vaga no Racha da Bia de quinta, 10/12 e você entrou!');
  await expect(nov).toContainText('Jogo novo: Futevôlei de domingo');
  await expect(page).toHaveScreenshot('novidades.png');
  await nov.getByRole('button', { name: 'Ok' }).click();
  await expect(nov).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.ecard')).toHaveCount(3);
  await expect(nov).toHaveCount(0);
});

test('novidades: primeira vez no aparelho e o que eu mesmo mudei não aparecem', async ({ page }) => {
  await abre(page);
  await expect(page.locator('.note.nov')).toHaveCount(0);
  // cancelo meu jogo; quando a nuvem devolve o jogo cancelado, não é novidade
  await page.getByRole('button', { name: /Racha da Bia/ }).click();
  await page.getByRole('button', { name: 'Cancelar jogo' }).click();
  await sheet(page).getByRole('button', { name: /Cancelar/ }).last().click();
  await sheet(page).getByRole('button', { name: 'Fechar' }).click();
  await page.evaluate(() => { QF_CLOUD.core.evs[0].cx = ['2026-12-10']; window.dispatchEvent(new CustomEvent('qfcloud', { detail: { type: 'data' } })); });
  await page.getByRole('button', { name: '← Jogos' }).click();
  await expect(page.locator('.ecard.cx')).toHaveCount(1);
  await expect(page.locator('.note.nov')).toHaveCount(0);
});

test('aviso no celular: só pede permissão depois do toque no botão', async ({ page }) => {
  await page.addInitScript(() => { window.QF_VAPID = 'chave-teste'; Object.defineProperty(Notification, 'permission', { get: () => 'default' }); });
  await abre(page);
  await page.evaluate(() => { QF_CLOUD.pushOn = async () => { QF_CLOUD.calls.push(['pushOn']); return true; }; });
  expect(await calls(page, 'pushOn')).toHaveLength(0);
  await expect(page).toHaveScreenshot('aviso-celular.png');
  await page.getByRole('button', { name: 'Avisar no celular' }).click();
  await expect(page.locator('#view .note')).toContainText(['Pronto! Os avisos vão chegar no seu celular.']);
  expect(await calls(page, 'pushOn')).toHaveLength(1);
});

/* grupo com conta: eu (adm) vejo etiquetas, dou adm e acho quem entrou sem estar ligado a um nome */
test('grupo: adm dá e tira adm, inclusive de quem não está ligado a um jogador', async ({ page }) => {
  await page.addInitScript(() => {
    let c; Object.defineProperty(window, 'QF_CLOUD', { configurable: true, get: () => c, set: v => {
      c = v; v.group.membros.push('u-novo'); v.group.perfis['u-novo'] = { nome: 'Marcos', pid: null };
      setTimeout(() => { v.setAdmin = (...a) => { v.calls.push(['setAdmin', ...a]); return Promise.resolve(); }; });
    } });
  });
  await abre(page, true);
  await page.locator('[data-act="tab:galera"]').click();
  await expect(page.getByRole('button', { name: 'Copiar link' })).toBeVisible();
  await expect(page.locator('.mem li', { hasText: 'Org' })).toContainText('criador · adm');
  await page.locator('.mem').getByRole('button', { name: /Marcos/ }).click();
  await sheet(page).getByRole('button', { name: 'Tornar adm' }).click();
  expect(await calls(page, 'setAdmin')).toEqual([['setAdmin', 'u-novo', true]]);
});

test('membro: não convida nem gerencia; chamada sem botões de organizador', async ({ page }) => {
  await abre(page);
  await page.locator('[data-act="tab:galera"]').click();
  await expect(page.getByRole('button', { name: 'Copiar link' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '+ Novo jogador' })).toHaveCount(0);
  await expect(page.locator('[data-act^="memb:"], [data-act^="editp:"]')).toHaveCount(0);
  await page.locator('[data-act="tab:agenda"]').click();
  await page.getByRole('button', { name: /Vôlei do Org/ }).click();
  await page.locator('[data-act="step:chamada"]').click();
  await expect(page.locator('#view')).toContainText('A chamada deste jogo ainda não foi feita.');
  await expect(page.getByRole('button', { name: 'Fazer a chamada deste jogo' })).toHaveCount(0);
});

test('organizador: zerar limpa faltas e partidas e apaga a marca de falta na nuvem', async ({ page }) => {
  const dados = { ...DADOS, players: [jog(1, 'Org'), { ...jog(2, 'Bia'), furos: 2 }] };
  await abre(page, true, dados, `
    C.presencas['emeu@2026-12-10'][2].nf = 1;
    C.dias = { '2026-12-10': { ev: [], h: [{ m: 1, sp: 'volei', a: [1], b: [2], w: 'a', d: '2026-12-10' }] } };`);
  await page.locator('[data-act="tab:galera"]').click();
  await page.locator('[data-act="grpseg:ranking"]').click();
  await expect(page.locator('#view')).toContainText('1 partida de vôlei');
  await page.locator('[data-act="grpseg:ajustes"]').click();
  await page.getByRole('button', { name: /Zerar faltas e ranking/ }).click();
  await sheet(page).getByRole('button', { name: 'Zerar tudo' }).click();
  await expect(page.locator('#view .note')).toContainText('faltas e ranking zerados');
  expect(await calls(page, 'pres')).toEqual([['pres', 'emeu@2026-12-10', 2, { s: 'vai', at: 1 }]]);
  await page.locator('[data-act="grpseg:ranking"]').click();
  await expect(page.locator('#view')).toContainText('0 partidas de vôlei');
  await page.locator('[data-act="grpseg:pessoas"]').click();
  await expect(page.locator('#view .furo')).toHaveCount(0);
});

test('membro: troca o lado no próprio celular sem precisar ser organizador', async ({ page }) => {
  await abre(page, false, { ...DADOS, live: 'eorg' }); // chamada já feita
  await page.getByRole('button', { name: /Vôlei do Org/ }).click();
  await page.locator('[data-act="step:placar"]').click();
  await page.getByRole('button', { name: 'Trocar de lado' }).click();
  await expect(page.locator('body')).toHaveClass(/inv/);
  await expect(page.getByRole('button', { name: 'Cara ou coroa' })).toBeHidden(); // não está marcando o placar
});

/* Texto de outra pessoa nunca pode virar código na tela: cada campo leva uma imagem quebrada que se denuncia em __rodou */
const RUIM = campo => `"><img src=x onerror="(window.__rodou=window.__rodou||[]).push('${campo}')">`;
const rodou = async page => {
  expect(await page.locator('img[src="x"]').count()).toBe(0);
  expect(await page.evaluate(() => window.__rodou || [])).toEqual([]);
};

test('segurança: texto gravado por quem marca o placar não roda na tela de ninguém', async ({ page }) => {
  const d = '2026-12-10', dados = {
    ...DADOS, sp: 'volei', per: 2, m: 2, live: 'emeu', present: [1, 2],
    A: [1, RUIM('A')], B: [2, RUIM('B')], Q: [RUIM('Q')], st: { a: RUIM('st.a'), b: RUIM('st.b') }, clk: { left: RUIM('clk'), run: false, at: 0 },
  };
  const h = { m: 1, sp: 'volei', a: [1], b: [2], w: 'a', d, jg: 'emeu' };
  const e = { id: 1, m: 2, sp: 'volei', d, side: 'a', k: 'pt', v: 1, sc: 1, pid: null, t: '10:00', jg: 'emeu' };
  const dias = { [d]: {
    h: [{ ...h, sa: 25, sb: 20, t: '09:30' }, { ...h, m: 0, sa: RUIM('h.sa'), sb: RUIM('h.sb'), u: RUIM('h.u'), t: RUIM('h.t') }],
    ev: [{ ...e, id: 1, t: RUIM('e.t') }, { ...e, id: 2, k: RUIM('e.k') }, { ...e, id: 3, side: RUIM('e.side') }, { ...e, id: 4, v: RUIM('e.v') }],
  } };
  await abre(page, true, dados, `C.dias=${JSON.stringify(dias)};`);

  await page.locator('[data-act="tab:galera"]').click();
  await page.locator('[data-act="grpseg:partidas"]').click();
  await expect(page.locator('.partidas li')).toHaveCount(2);
  await expect(page.locator('.partidas')).toContainText('09:30'); // horário de verdade continua
  await expect(page.locator('.partidas')).toContainText('25 × 20');
  await rodou(page);
  for (const i of [0, 1]) {
    await page.locator('.partidas [data-act^="hed:"]').nth(i).click();
    await expect(sheet(page)).toContainText('Corrigir partida');
    await rodou(page);
    await sheet(page).getByRole('button', { name: 'Cancelar' }).click();
  }
  await page.locator('[data-act="grpseg:ranking"]').click();
  await rodou(page);

  await page.locator('[data-act="tab:agenda"]').click();
  await page.getByRole('button', { name: /Racha da Bia/ }).click();
  for (const passo of ['chamada', 'times', 'placar', 'ranking']) {
    await page.locator(`.steps [data-act="step:${passo}"]`).click();
    await rodou(page);
  }
});

test('segurança: cadastro, regras do jogo e partidas adulterados não viram HTML nem travam a tela', async ({ page }) => {
  const d = '2026-12-10', h = { m: 1, sp: 'volei', a: [1], b: [2], sa: 25, sb: 20, w: 'a', d, t: '09:30' };
  const dados = { ...DADOS, players: [{ ...jog(1, 'Org'), furos: RUIM('furos') }, jog(2, 'Bia'), jog(RUIM('id'), 'Falso')],
    evs: [...DADOS.evs, { ...jogo('emau', 'Jogo ruim', 4, 'u-x'), dow: RUIM('dow') }], per: RUIM('per'), tgt: { volei: RUIM('tgt') }, dur: { volei: RUIM('dur') } };
  await abre(page, true, dados, `C.dias=${JSON.stringify({ [d]: { ev: [], h: [h, { ...h, m: 2, w: RUIM('w') }, { ...h, m: 3, d: RUIM('d') }] } })};`);
  await page.getByRole('button', { name: /Racha da Bia/ }).click();
  for (const passo of ['times', 'ranking', 'regras', 'presenca']) { await page.locator(`.steps [data-act="step:${passo}"]`).click(); await rodou(page); }
  await page.locator('[data-act="tab:galera"]').click();
  for (const aba of ['pessoas', 'ranking', 'partidas']) { await page.locator(`[data-act="grpseg:${aba}"]`).click(); await rodou(page); }
  await expect(page.locator('.partidas li')).toHaveCount(1);
});

test('membro: jogo novo leva a conta no id, do tamanho que as regras aceitam', async ({ page }) => {
  await abre(page);
  await page.getByRole('button', { name: '+ Novo jogo' }).click();
  await page.locator('#ef-n').fill('Racha extra');
  await sheet(page).getByRole('button', { name: 'Criar jogo' }).click();
  await expect.poll(async () => (await calls(page, 'addEvent')).length).toBe(1);
  const [c] = await calls(page, 'addEvent');
  expect(c[1].id).toMatch(/^e[a-z0-9]{8,9}_u-eu$/);
});

test('visitante: não vê os nomes livres da lista, entra com o próprio', async ({ page }) => {
  await abre(page, false, { ...DADOS, evs: [DADOS.evs[0]], players: [...DADOS.players, jog(3, 'Livre')] }, `C.isVisitor=()=>true;C.myGame=()=>'emeu';C.myPid=()=>null;C.group.perfis['u-eu']={nome:'Bia',pid:null,visitante:true};`);
  await expect.poll(async () => (await calls(page, 'addMe')).length).toBe(1);
  await expect(page.locator('[data-act^="pickpid:"]')).toHaveCount(0);
});

test('segurança: jogo criado por membro e nome de grupo não rodam código', async ({ page }) => {
  const mau = { ...jogo('e9' + RUIM('ev.id'), 'Racha', 4, 'u-eu'), min: RUIM('ev.min'), vagas: RUIM('ev.vagas'), t: RUIM('ev.t'), f: RUIM('ev.f') };
  await abre(page, false, { ...DADOS, evs: [mau] });
  await rodou(page);
  await page.locator('.ehead').click();
  await expect(page.locator('.steps')).toBeVisible();
  await rodou(page);

  await page.evaluate(nome => { QF_CLOUD.error = `Você não faz mais parte do grupo ${nome}.`; dispatchEvent(new CustomEvent('qfcloud', { detail: { type: 'status' } })); }, RUIM('grupo'));
  await expect(page.locator('#view .note').first()).toContainText('Você não faz mais parte do grupo');
  await rodou(page);
});

test('segurança: esporte que não existe não trava a agenda nem as partidas', async ({ page }) => {
  const d = '2026-12-10', h = { m: 1, sp: 'volei', a: [1], b: [2], sa: 25, sb: 20, w: 'a', d, t: '09:30' };
  const mau = sp => ({ ...jogo('emau', 'Jogo estranho', 4, 'u-x'), sp });
  const dias = { [d]: { h: [h, { ...h, m: 2, sp: 'xadrez' }, { ...h, m: 3, sp: 'constructor' }], ev: [] } };
  await abre(page, true, { ...DADOS, evs: [...DADOS.evs, mau('xadrez')] }, `C.dias=${JSON.stringify(dias)};`); // abre() confere os 3 jogos
  await page.locator('[data-act="tab:galera"]').click();
  await page.locator('[data-act="grpseg:partidas"]').click();
  await expect(page.locator('.partidas li')).toHaveCount(3);

  // o organizador consegue abrir e excluir o jogo estranho
  await page.locator('[data-act="tab:agenda"]').click();
  await page.getByRole('button', { name: /Jogo estranho/ }).click();
  await page.locator('details.more summary').click();
  await page.getByRole('button', { name: 'Excluir este jogo' }).click();
  await sheet(page).getByRole('button', { name: 'Excluir' }).click();
  await expect(page.locator('.ecard')).toHaveCount(2);
});

test('organizador: tirar alguém avisa que o link de convite mudou', async ({ page }) => {
  await abre(page, true, DADOS, `C.group.membros.push('u-ze');C.group.perfis['u-ze']={nome:'Zé',pid:null};C.removeMember=async u=>{C.calls.push(['removeMember',u])};`);
  await page.locator('[data-act="tab:galera"]').click();
  await page.locator('[data-act="memb:u-ze"]').click();
  await sheet(page).getByRole('button', { name: 'Tirar do grupo' }).click();
  await expect(sheet(page)).toContainText('O link de convite muda, e o antigo para de funcionar.');
  await sheet(page).getByRole('button', { name: 'Tirar do grupo' }).click();
  await expect(page.locator('#view .note').first()).toContainText('O link de convite mudou: mande o novo');
  expect(await calls(page, 'removeMember')).toEqual([['removeMember', 'u-ze']]);
});

test('membro: "Quem sou eu" some depois de escolher; quem troca é o organizador', async ({ page }) => {
  await abre(page);
  await page.locator('[data-act="tab:galera"]').click();
  await page.locator('[data-act="grpseg:ajustes"]').click();
  await expect(page.getByRole('button', { name: /Meu perfil/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Quem sou eu/ })).toHaveCount(0);
});

test('membro marcando o placar: cada ponto fica com quem fez, mesmo com a nuvem respondendo no meio', async ({ page }) => {
  // só organizador grava eid (próximo número de lance): pra quem só marca, o da nuvem fica parado em 1
  const dados = { ...DADOS, sp: 'volei', per: 1, m: 1, eid: 1, live: 'emeu', present: [1, 2], A: [1], B: [2], Q: [], st: { a: 0, b: 0 }, clk: { left: 0, run: false, at: 0 } };
  await abre(page, false, dados, `C.group.marcador='u-eu';
    C.push=S=>{C.dias={'2026-12-10':JSON.parse(JSON.stringify({ev:S.ev,h:S.h}))};setTimeout(()=>dispatchEvent(new CustomEvent('qfcloud',{detail:{type:'data'}})))};`);
  await page.getByRole('button', { name: /Racha da Bia/ }).click();
  await page.locator('.steps [data-act="step:placar"]').click();
  const lances = () => page.evaluate(() => ((QF_CLOUD.dias['2026-12-10'] || {}).ev || []).map(e => [e.id, e.side, e.pid]));
  const quer = [];
  for (const [lado, pid] of [['a', 1], ['b', 2], ['a', 1]]) {
    await page.locator(`[data-act^="add:${lado}:"]`).first().click();
    await sheet(page).locator(`[data-act="who:${pid}"]`).click();
    quer.push([quer.length + 1, lado, pid]);
    await expect.poll(lances).toEqual(quer);
  }
  await page.locator('[data-act="undo"]').click();
  await expect.poll(lances).toEqual(quer.slice(0, 2));
});

test('membro marcando o placar: faz a melhor de 3 sem gravar campo de organizador; tirar gente do jogo não aparece', async ({ page }) => {
  const dados = { ...DADOS, sp: 'volei', per: 1, m: 1, eid: 1, md: { volei: 3 }, tgt: { volei: 1 }, by2: { volei: false }, live: 'emeu', present: [1, 2], A: [1], B: [2], Q: [], st: { a: 0, b: 0 }, clk: { left: 0, run: false, at: 0 } };
  await abre(page, false, dados, `C.group.marcador='u-eu';window.ENVIOS=[];C.push=S=>ENVIOS.push(JSON.parse(JSON.stringify(S)));`);
  await page.getByRole('button', { name: /Racha da Bia/ }).click();
  await page.locator('.steps [data-act="step:placar"]').click();
  await expect(page.getByRole('button', { name: 'Alguém vai descansar?' })).toHaveCount(0);
  await page.locator('[data-act="add:a:1"]').click();
  await sheet(page).locator('[data-act="who:1"]').click();
  await expect(sheet(page)).toContainText('Laranja 1 × 0 Azul');
  await expect(sheet(page).getByRole('button', { name: 'Alguém vai descansar?' })).toHaveCount(0);
  await sheet(page).getByRole('button', { name: 'Próximo jogo, mesmos times' }).click();
  await expect(page.locator('.jogos b')).toHaveText(['1', '0']);
  // as regras do banco só deixam quem marca mexer em A, B, Q, st, m e clk
  const mudou = await page.evaluate(d => { const S = ENVIOS.at(-1); return ['present', 'fora', 'md', 'A', 'B', 'Q', 'st'].filter(k => JSON.stringify(S[k]) !== JSON.stringify(d[k] ?? [])); }, dados);
  expect(mudou).toEqual([]);
});

test('fim da partida aberto e outro celular muda os times: confere de novo; se já encerraram, não salva outra vez', async ({ page }) => {
  const core = { ...DADOS, players: [1, 2, 3, 4, 5].map(i => jog(i, 'J' + i)), nid: 6, sp: 'volei', per: 1, rule: 'fila', max: 0, m: 1, eid: 1, tgt: { volei: 1 }, by2: { volei: false }, live: 'emeu', present: [1, 2, 3, 4], A: [1], B: [2], Q: [3, 4], st: { a: 0, b: 0 }, clk: { left: 0, run: false, at: 0 } };
  await abre(page, false, core, `C.group.marcador='u-eu';window.ENVIOS=[];C.push=S=>ENVIOS.push(JSON.parse(JSON.stringify(S)));`);
  const chega = x => page.evaluate(x => { Object.assign(QF_CLOUD.core, x); dispatchEvent(new CustomEvent('qfcloud', { detail: { type: 'data' } })); }, x);
  const ponto = async () => { await page.locator('[data-act="add:a:1"]').click(); await sheet(page).locator('[data-act^="who:"]').first().click(); };
  await page.getByRole('button', { name: /Racha da Bia/ }).click();
  await page.locator('.steps [data-act="step:placar"]').click();
  await ponto();
  await chega({ present: [1, 2, 4], Q: [4] }); // o 3 parou, pelo celular de quem organiza
  await sheet(page).getByRole('button', { name: 'Confirmar rodízio' }).click();
  await expect(sheet(page)).toContainText('Os times mudaram em outro celular');
  await sheet(page).getByRole('button', { name: 'Confirmar rodízio' }).click();
  const s = await page.evaluate(() => ENVIOS.at(-1));
  expect([s.A, s.B, s.Q, s.h.length, s.h[0].sa]).toEqual([[1], [4], [2], 1, 1]);
  await ponto();
  await chega({ m: 9 });
  const n = await page.evaluate(() => ENVIOS.length);
  await sheet(page).getByRole('button', { name: 'Confirmar rodízio' }).click();
  await expect(page.locator('#view .note').first()).toContainText('já foi encerrada em outro celular');
  expect(await page.evaluate(() => ENVIOS.length)).toBe(n);
});

test('quem organiza pôs alguém pra descansar: quem só marca o placar encerra a partida sem gravar campo proibido', async ({ page }) => {
  const saiu = { d: '2026-12-10', m: { 3: 1 }, p: { m: 1, ids: [3] } };
  const core = { ...DADOS, players: [1, 2, 3, 4].map(i => jog(i, 'J' + i)), nid: 5, sp: 'volei', per: 1, rule: 'fila', max: 0, m: 1, eid: 1, tgt: { volei: 1 }, by2: { volei: false }, live: 'emeu', present: [1, 2, 3, 4], fora: [], saiu, A: [1], B: [2], Q: [3, 4], st: { a: 0, b: 0 }, clk: { left: 0, run: false, at: 0 } };
  await abre(page, false, core, `C.group.marcador='u-eu';window.ENVIOS=[];C.push=S=>ENVIOS.push(JSON.parse(JSON.stringify(S)));`);
  await page.getByRole('button', { name: /Racha da Bia/ }).click();
  await page.locator('.steps [data-act="step:placar"]').click();
  await page.locator('[data-act="add:a:1"]').click(); await sheet(page).locator('[data-act="who:1"]').click();
  await sheet(page).getByRole('button', { name: 'Confirmar rodízio' }).click();
  const s = await page.evaluate(() => ENVIOS.at(-1));
  expect([s.A, s.B, s.Q]).toEqual([[1], [4], [2, 3]]);
  expect([s.saiu, s.fora, s.present]).toEqual([saiu, [], [1, 2, 3, 4]]);
});

test('sair do grupo: deixa também de ser organizador no banco', async ({ page }) => {
  const g = { nome: 'Vôlei', dono: 'u-org', admins: ['u-org', 'u-eu'], membros: ['u-org', 'u-eu'], perfis: { 'u-org': { nome: 'Org' }, 'u-eu': { nome: 'Bia' } }, convite: 'x', dados: DADOS };
  await abreNuvem(page, '/', { 'usuarios/u-eu': { grupos: ['g1'], atual: 'g1', nomes: { g1: 'Vôlei' }, termos: { v: TERMOS } }, 'grupos/g1': g }, { uid: 'u-eu', displayName: 'Bia', email: '' });
  await page.waitForFunction(() => window.QF_CLOUD && QF_CLOUD.status === 'ready');
  await page.evaluate(() => QF_CLOUD.leave());
  const saiu = await page.evaluate(() => GRAVOU.find(x => x[0] === 'update' && x[1] === 'grupos/g1' && 'membros' in x[2]));
  expect(saiu[2]).toMatchObject({ membros: 'u-eu', admins: 'u-eu' });
});

/* cloud.js de verdade, com os módulos do Firebase trocados por um banco de mentira na página:
   BANCO = {caminho: dados}; GRAVOU = o que o app mandou gravar.
   CONTA = quem entra ao tocar no Google; no celular a página recarrega, como no redirect de verdade.
   LEITURA = 'cache' (sem internet, com cópia no aparelho) ou 'erro'. O aceite gravado continua no banco depois de recarregar */
const SDK = {
  app: 'export const initializeApp = () => ({});',
  auth: `export class GoogleAuthProvider { setCustomParameters() {} }
    let avisa; const guarda = u => sessionStorage.setItem('sdk.eu', JSON.stringify(u)), entra = u => { guarda(u); avisa(u); return { user: u }; };
    export const getAuth = () => ({}), getRedirectResult = async () => null,
      onAuthStateChanged = (a, f) => { avisa = f; setTimeout(() => f(window.EU || JSON.parse(sessionStorage.getItem('sdk.eu')))); },
      signInWithPopup = async () => { if (window.FECHOU) throw { code: 'auth/popup-closed-by-user' }; return entra(window.CONTA); },
      signInWithRedirect = async () => { guarda(window.CONTA); location.reload(); },
      signInAnonymously = async () => entra({ uid: 'u-ze', isAnonymous: true }), updateProfile = async () => {},
      signOut = async () => { window.EU = null; sessionStorage.removeItem('sdk.eu'); sessionStorage.setItem('sdk.saiu', '1'); };`,
  firestore: `const { BANCO } = window, G = window.GRAVOU = [], foto = p => ({ id: p.split('/').pop(), exists: () => p in BANCO, data: () => BANCO[p], metadata: { fromCache: window.LEITURA === 'cache' } });
    for (const k of Object.keys(localStorage)) if (k.startsWith('sdk.')) BANCO[k.slice(4)] = { ...BANCO[k.slice(4)], termos: JSON.parse(localStorage[k]) };
    const caminho = (b, ...s) => [...(typeof b === 'string' ? [b] : []), ...s].join('/'), grava = tipo => async (p, d) => { G.push([tipo, p, d]); if (d && d.termos) localStorage.setItem('sdk.' + p, JSON.stringify(d.termos)); };
    export const initializeFirestore = () => ({}), persistentLocalCache = () => 0, persistentMultipleTabManager = () => 0, doc = caminho, collection = caminho,
      getDoc = async p => { if (window.LEITURA === 'erro' && p.startsWith('usuarios/')) throw { code: 'unavailable' }; return foto(p); }, getDocFromServer = getDoc, setDoc = grava('set'), updateDoc = grava('update'), deleteDoc = grava('delete'), runTransaction = async (db, f) => f({ get: getDoc, update: (p, d) => { G.push(['transacao', p, d]); }, delete: p => { G.push(['transacao', p, null]); } }),
      arrayUnion = x => x, arrayRemove = x => x, deleteField = () => null, serverTimestamp = () => 'AGORA',
      onSnapshot = (p, f) => { setTimeout(() => f(p in BANCO ? foto(p) : { forEach() {} })); return () => {}; },
      writeBatch = () => { const l = []; return { set: (p, d) => l.push(['set', p, d]), update: (p, d) => l.push(['update', p, d]), delete: p => l.push(['delete', p]), commit: async () => { G.push(['lote', l]); } }; };`,
};
async function abreNuvem(page, url, banco, eu) {
  await page.addInitScript(([b, u]) => { window.BANCO = b; window.EU = u; }, [banco, eu]);
  await page.route('**/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.QF_FIREBASE={}' }));
  await page.route('https://www.gstatic.com/**', r => r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: SDK[/firebase-(\w+)\.js/.exec(r.request().url())[1]] }));
  await page.goto(url);
}

for (const [quem, admins, limpa] of [['organizador', ['u-eu', 'u-saiu'], true], ['membro', ['u-org', 'u-saiu'], false]])
  test(`quem saiu e ficou como organizador: ${quem} ${limpa ? 'limpa a lista ao abrir' : 'não tenta gravar'}`, async ({ page }) => {
    const g = { nome: 'Vôlei', dono: admins[0], admins, membros: ['u-org', 'u-eu'], perfis: { 'u-org': { nome: 'Org' }, 'u-eu': { nome: 'Bia' } }, convite: 'x', dados: DADOS };
    await abreNuvem(page, '/', { 'usuarios/u-eu': { grupos: ['g1'], atual: 'g1', nomes: { g1: 'Vôlei' }, termos: { v: TERMOS } }, 'grupos/g1': g }, { uid: 'u-eu', displayName: 'Bia', email: '' });
    await page.waitForFunction(() => window.QF_CLOUD && QF_CLOUD.status === 'ready');
    const envios = await page.evaluate(() => GRAVOU.filter(x => x[0] === 'update' && 'admins' in x[2]).map(x => x[2]));
    expect(envios).toEqual(limpa ? [{ admins: 'u-saiu' }] : []);
  });

test('convite desativado: a tela avisa que o link não vale mais', async ({ page }) => {
  await abreNuvem(page, '/?c=velho', { 'convites/velho': { gid: 'g1', desativado: true } });
  await expect(page.locator('.hero')).toContainText('Esse link de convite não vale mais. Peça um link novo pra quem organiza.');
  await expect(page.locator('.hero')).not.toContainText('Você foi chamado');
});

test('organizador: trocar o link desativa o convite antigo em vez de apagar', async ({ page }) => {
  await abreNuvem(page, '/', {
    'usuarios/u-org': { grupos: ['g1'], atual: 'g1', nomes: { g1: 'Vôlei' }, termos: { v: TERMOS } }, 'convites/velho': { gid: 'g1', nome: 'Vôlei' },
    'grupos/g1': { nome: 'Vôlei', dono: 'u-org', admins: ['u-org'], membros: ['u-org'], perfis: { 'u-org': { nome: 'Org', pid: 1 } }, convite: 'velho', dados: DADOS },
  }, { uid: 'u-org', displayName: 'Org' });
  await page.locator('[data-act="tab:galera"]').click();
  await page.locator('[data-act="grpseg:ajustes"]').click();
  await page.locator('[data-act="newinv"]').click();
  await sheet(page).getByRole('button', { name: 'Trocar', exact: true }).click();
  await expect.poll(() => page.evaluate(() => GRAVOU.filter(g => g[0] === 'lote').length)).toBe(1);
  await page.waitForTimeout(200); // o app antigo apagava logo depois do lote
  const gravou = await page.evaluate(() => GRAVOU), lote = gravou.find(g => g[0] === 'lote')[1], tok = lote[0][2].convite;
  expect(tok).toMatch(/^[a-z2-9]{15}$/);
  expect(lote).toEqual([['update', 'grupos/g1', { convite: tok }], ['set', `convites/${tok}`, { gid: 'g1', nome: 'Vôlei' }], ['set', 'convites/velho', { gid: 'g1', desativado: true }]]);
  expect(gravou.filter(g => g[0] === 'delete')).toEqual([]);
});

/* Excluir conta: a nuvem é falsa, então aqui vale o que a tela mostra e o que ela manda pro deleteAccount.
   O que cada pessoa pode apagar está em tests-regras/. */
const EXCLUIR = plano => `
C.deletePlan = async () => (${JSON.stringify(plano)});
C.reauth = () => { C.calls.push(['reauth']); C.deletePlan = async () => ({ grupos: [] }); return Promise.resolve(); };
C.deleteAccount = async d => { C.calls.push(['deleteAccount', d]); localStorage.setItem('mandou', JSON.stringify(d)); return !window.QF_FALHA; };
`;
const abreExcluir = async page => {
  await page.locator('[data-act="tab:galera"]').click();
  await page.locator('[data-act="grpseg:ajustes"]').click();
  await page.getByRole('button', { name: /Excluir minha conta/ }).click();
};
const OUTRA = { uid: 'u-ana', nome: 'Ana <b>', adm: true };
const MEUS = { grupos: [
  { gid: 'g1', nome: 'Vôlei da firma', dono: false, outros: 5, herdeiros: [], pix: false },
  { gid: 'g2', nome: 'Racha', dono: true, outros: 2, herdeiros: [OUTRA], pix: true },
  { gid: 'g3', nome: 'Só meu', dono: true, outros: 0, herdeiros: [], pix: false },
] };

test('excluir conta: dono escolhe quem fica com o grupo antes de excluir', async ({ page }) => {
  await abre(page, false, DADOS, EXCLUIR(MEUS));
  await abreExcluir(page);
  await expect(sheet(page)).toContainText('Você sai do grupo.');
  await expect(sheet(page)).toContainText('Você é dono e tem mais 2 pessoas no grupo.');
  await expect(sheet(page)).toContainText('Só você está neste grupo. Ele é apagado inteiro.');
  await expect(sheet(page)).toContainText('o app não sabe de quem ela é');
  await expect(sheet(page)).toHaveScreenshot('excluir-conta.png');
  await sheet(page).getByRole('button', { name: 'Excluir de vez' }).click(); // sem escolher, não vai
  expect(await calls(page, 'deleteAccount')).toEqual([]);
  await sheet(page).getByLabel('O que fazer com o grupo').selectOption({ label: 'Passar para Ana <b> (adm)' });
  await page.evaluate(() => localStorage.setItem('quemfica.visto.g9', '{}'));
  await sheet(page).getByRole('button', { name: 'Excluir de vez' }).click();
  await expect(page.locator('#view .note', { hasText: 'Pronto, sua conta foi excluída.' })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mandou')))).toEqual({ g2: 'u-ana' });
  expect(await page.evaluate(() => localStorage.getItem('quemfica.visto.g9'))).toBeNull(); // o que era do grupo sai do aparelho
});

test('excluir conta: apagar pra todo mundo vai vazio, e se falhar o app continua', async ({ page }) => {
  await page.addInitScript(() => { window.QF_FALHA = true; });
  await abre(page, false, DADOS, EXCLUIR(MEUS));
  await abreExcluir(page);
  await sheet(page).getByLabel('O que fazer com o grupo').selectOption('apaga');
  await sheet(page).getByRole('button', { name: 'Excluir de vez' }).click();
  await expect(sheet(page)).toBeHidden();
  expect(await calls(page, 'deleteAccount')).toEqual([['deleteAccount', { g2: '' }]]);
  await expect(page.locator('#view h2').first()).toContainText('Vôlei da firma');
});

test('excluir conta: login antigo pede a conta do Google antes, e nada é apagado', async ({ page }) => {
  await abre(page, false, DADOS, EXCLUIR({ entrar: true }));
  await abreExcluir(page);
  await expect(sheet(page).getByRole('button', { name: 'Excluir de vez' })).toHaveCount(0);
  await sheet(page).getByRole('button', { name: 'Confirmar com Google' }).click();
  await expect(sheet(page).getByRole('button', { name: 'Excluir de vez' })).toBeVisible();
  expect(await calls(page, 'reauth')).toHaveLength(1);
  expect(await calls(page, 'deleteAccount')).toEqual([]);
});

test('excluir conta: na volta do Google a tela abre de novo sem excluir', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('quemfica.excluir', '1'));
  await abre(page, false, DADOS, EXCLUIR({ grupos: [] }));
  await expect(sheet(page).getByRole('button', { name: 'Excluir de vez' })).toBeVisible();
  expect(await calls(page, 'deleteAccount')).toEqual([]);
});

test('excluir conta: quem entrou só com o nome acha em Meu nome', async ({ page }) => {
  await abreConvite(page, '/?c=x&j=emeu');
  await page.locator('#an-n').fill('Zé');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Confirmar só com meu nome' }).click();
  await page.evaluate(() => { QF_CLOUD.deletePlan = async () => ({ grupos: [] }); });
  await page.getByRole('button', { name: 'Meu nome' }).click();
  await expect(sheet(page).getByRole('link', { name: 'Política de privacidade' })).toBeVisible();
  await sheet(page).getByRole('button', { name: 'Excluir meus dados' }).click();
  await expect(sheet(page).getByRole('button', { name: 'Excluir de vez' })).toBeVisible();
});

test('política de privacidade: abre pelo app e leva à exclusão', async ({ page }) => {
  await abre(page);
  await page.locator('[data-act="tab:galera"]').click();
  await page.locator('[data-act="grpseg:ajustes"]').click();
  await page.getByRole('link', { name: 'Política de privacidade' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Política de privacidade');
  await expect(page.locator('#excluir')).toHaveText('Excluir sua conta e seus dados');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

/* Luan (3) e Raul (4): convidados do Vôlei do Org, um deles só com presença de outra semana */
const COM_CONVIDADOS = { ...DADOS, nid: 5, players: [...DADOS.players, { ...jog(3, 'Luan'), v: true, vev: 'eorg' }, { ...jog(4, 'Raul'), v: true, vev: 'eorg' }] };
const PRESENCA_VELHA = `C.presencas['eorg@2026-12-05'] = { 3: { s: 'vai', at: 1, nf: 1 } };`;

test('convidado: fora do "Sem resposta" e dá pra tirar em Grupo › Convidados', async ({ page }) => {
  await abre(page, true, COM_CONVIDADOS, PRESENCA_VELHA);
  await page.getByRole('button', { name: /Vôlei do Org/ }).click();
  await expect(page.locator('#view')).toContainText('Sem resposta 1'); // só a Bia
  await expect(page.locator('#view')).not.toContainText('Luan');
  await page.getByRole('button', { name: '← Jogos' }).click();

  await page.locator('[data-act="tab:galera"]').click();
  const conv = page.locator('.convs');
  await expect(conv.locator('li', { hasText: 'Luan' })).toContainText('Vôlei do Org · 1 falta');
  await expect(page).toHaveScreenshot('convidados.png');
  await conv.getByRole('button', { name: 'Tirar Luan' }).click();
  await expect(sheet(page)).toContainText('Não dá pra desfazer');
  await sheet(page).getByRole('button', { name: 'Tirar', exact: true }).click();
  await expect(conv.locator('li')).toHaveCount(1);
  expect(await calls(page, 'pres')).toEqual([['pres', 'eorg@2026-12-05', 3, null]]);
});

test('convidado: em Marcar por alguém, repetir o nome não duplica e Tirar volta pra lista', async ({ page }) => {
  await abre(page, true, COM_CONVIDADOS);
  await page.getByRole('button', { name: /Vôlei do Org/ }).click();
  await page.getByRole('button', { name: 'Marcar por alguém' }).click();
  const luans = sheet(page).locator('li', { hasText: /luan/i });
  const add = async n => { await page.locator('#vf-n').fill(n); await sheet(page).getByRole('button', { name: 'Adicionar convidado' }).click(); };
  await add('luan');
  await expect(luans).toHaveCount(1);
  await expect(luans).toContainText('Vai');
  await expect(sheet(page)).toHaveScreenshot('marcar-convidado.png');
  await add('Luan'); // o primeiro já vai: é outra pessoa
  await expect(luans).toHaveCount(2);

  await luans.first().getByRole('button', { name: 'Tirar Luan' }).click();
  // chegou dado da nuvem com a confirmação aberta: ela não pode sumir (o falso não guarda o segundo Luan)
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('qfcloud', { detail: { type: 'data' } })));
  await sheet(page).getByRole('button', { name: 'Tirar', exact: true }).click();
  await expect(sheet(page)).toContainText('Quem vai no Vôlei do Org?');
  await expect(luans).toHaveCount(0);
});

test('convidado: quem entrou pelo link sai pelo Tirar do grupo; membro comum não vê convidados', async ({ page }) => {
  const LINK = `C.group.membros.push('u-ze'); C.group.perfis['u-ze'] = { nome: 'Luan', pid: 3, visitante: true, jogo: 'eorg', semConta: true };`;
  await abre(page, true, COM_CONVIDADOS, LINK);
  await page.locator('[data-act="tab:galera"]').click();
  await page.getByRole('button', { name: 'Tirar Luan' }).click();
  await expect(sheet(page).getByRole('button', { name: 'Tirar do grupo e da lista de jogadores' })).toBeVisible();

  await page.addInitScript(() => Object.defineProperty(window, 'QF_ADMIN', { get: () => false, set() {} }));
  await page.reload();
  await page.locator('[data-act="tab:galera"]').click();
  await expect(page.locator('.roster')).toContainText('Bia');
  await expect(page.locator('.convs')).toHaveCount(0);
});

/* Aceite dos termos e da política: com o cloud.js de verdade e o banco de mentira (SDK) */
const GRUPO = { nome: 'Vôlei', dono: 'u-org', admins: ['u-org'], membros: ['u-org', 'u-eu'], perfis: { 'u-org': { nome: 'Org', pid: 1 }, 'u-eu': { nome: 'Bia', pid: 2 } }, convite: 'x', dados: DADOS };
const BIA = { uid: 'u-eu', displayName: 'Bia', email: '' };
const banco = termos => ({ 'usuarios/u-eu': { grupos: ['g1'], atual: 'g1', nomes: { g1: 'Vôlei' }, ...(termos ? { termos: { v: termos } } : {}) }, 'grupos/g1': GRUPO, 'convites/x': { gid: 'g1', nome: 'Vôlei' } });
const poe = (page, x) => page.addInitScript(x => Object.assign(window, x), x);
const aceites = page => page.evaluate(() => GRAVOU.filter(x => x[2] && x[2].termos).map(x => [x[0], x[1], x[2]]));
const caixa = page => page.getByRole('checkbox', { name: 'Li e aceito os Termos de uso e a Política de privacidade' });
const ACEITOU = uid => [['set', `usuarios/${uid}`, { termos: { v: TERMOS, em: 'AGORA' } }]];
const google = page => page.getByRole('button', { name: 'Entrar com Google' });
const pediu = page => page.getByRole('button', { name: 'Aceitar e continuar' });
const naAgenda = page => expect(page.locator('.ecard')).toHaveCount(2);

test('termos: Google sem marcar a caixa não entra; marcada, entra e grava o aceite depois do login', async ({ page }) => {
  await poe(page, { CONTA: BIA });
  await abreNuvem(page, '/', banco());
  await page.locator('.entrar').click();
  await expect(caixa(page)).not.toBeChecked();
  await google(page).click();
  await expect(page.locator('#ac-e')).toHaveText('Marque a caixa pra continuar.');
  await expect(caixa(page)).toBeFocused();
  await expect(caixa(page)).toHaveAttribute('aria-invalid', 'true');
  expect(await page.evaluate(() => QF_CLOUD.user)).toBeNull();
  expect(await page.evaluate(() => sessionStorage.getItem('quemfica.aceite'))).toBeNull();

  await page.keyboard.press('Space'); // o foco já está na caixa
  await expect(caixa(page)).toBeChecked();
  await expect(page.locator('#ac-e')).toBeEmpty();
  // fechou a janela do Google: nada gravado, e a caixa continua marcada mesmo se a tela redesenhar
  await page.evaluate(() => { window.FECHOU = true; });
  await google(page).click();
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('qfcloud', { detail: { type: 'status' } })));
  await expect(caixa(page)).toBeChecked();
  expect(await aceites(page)).toEqual([]);
  await page.evaluate(() => { window.FECHOU = false; });
  await google(page).click();
  await naAgenda(page);
  expect(await aceites(page)).toEqual(ACEITOU('u-eu'));
});

test('termos: só com o nome também precisa da caixa, e o nome digitado não se perde', async ({ page }) => {
  await page.clock.setFixedTime(QUINTA);
  await abreNuvem(page, '/?c=x&j=emeu', banco());
  const vai = page.getByRole('button', { name: 'Confirmar só com meu nome' });
  await page.locator('#an-n').fill('Zé');
  await vai.click();
  await expect(caixa(page)).toBeFocused();
  await expect(page.locator('#ac-e')).toBeVisible();
  await expect(page.locator('#an-n')).toHaveValue('Zé');
  expect(await page.evaluate(() => QF_CLOUD.user)).toBeNull();
  await caixa(page).check();
  await vai.click();
  await expect(page.locator('.ecard')).toHaveCount(1); // visitante só vê o jogo do link
  expect(await aceites(page)).toEqual(ACEITOU('u-ze'));
  const entrou = await page.evaluate(() => GRAVOU.find(x => x[0] === 'update' && x[1] === 'grupos/g1')[2]['perfis.u-ze']);
  expect(entrou).toMatchObject({ nome: 'Zé', visitante: true, semConta: true, jogo: 'emeu' });
});

test.describe('no iPhone', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' });
  test('termos: o aceite sobrevive à ida ao Google, que recarrega a página, e o convite também', async ({ page }) => {
    await poe(page, { CONTA: { uid: 'u-novo', displayName: 'Nina', email: '' } });
    await abreNuvem(page, '/?c=x', banco());
    await caixa(page).check();
    expect(await aceites(page)).toEqual([]);
    await Promise.all([page.waitForEvent('load'), google(page).click()]);
    await expect(page.getByRole('button', { name: 'Entrar no grupo' })).toBeVisible();
    expect(await aceites(page)).toEqual(ACEITOU('u-novo'));
    expect(await page.evaluate(() => sessionStorage.getItem('quemfica.aceite'))).toBeNull();
  });
});

for (const [nome, versao, texto] of [['conta antiga', null, 'Falta só um passo.'], ['versão nova', '2020-01-01', 'Nossos textos mudaram.']])
  test(`termos: ${nome} pede uma vez, antes de abrir o grupo`, async ({ page }) => {
    await page.clock.setFixedTime(QUINTA);
    await abreNuvem(page, '/', banco(versao), BIA);
    await expect(pediu(page)).toBeVisible();
    await expect(page.locator('.hero')).toContainText(texto);
    await expect(page.getByRole('button', { name: 'Sair da conta' })).toBeVisible();
    expect(await page.evaluate(() => [QF_CLOUD.group, GRAVOU])).toEqual([null, []]); // nada aberto nem gravado ainda
    if (!versao) await expect(page).toHaveScreenshot('termos-conta-antiga.png');
    await pediu(page).click();
    await naAgenda(page);
    expect(await aceites(page)).toEqual(ACEITOU('u-eu'));
    await page.reload();
    await naAgenda(page);
    await expect(pediu(page)).toHaveCount(0);
    expect(await aceites(page)).toEqual([]);
  });

test('termos: quem já aceitou uma versão mais nova não é perguntado por um app antigo', async ({ page }) => {
  await abreNuvem(page, '/', banco('2099-01-01'), BIA);
  await naAgenda(page);
  expect(await aceites(page)).toEqual([]);
});

test('termos: Sair da conta não grava aceite e volta pro modo sem conta', async ({ page }) => {
  await abreNuvem(page, '/', banco());
  await page.evaluate(u => sessionStorage.setItem('sdk.eu', JSON.stringify(u)), BIA);
  await page.reload();
  await expect(pediu(page)).toBeVisible();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('sdk.')))).toEqual([]);
});

test('termos: conta antiga abrindo convite aceita primeiro e o convite continua', async ({ page }) => {
  await abreNuvem(page, '/?c=x&j=emeu', { ...banco(), 'usuarios/u-novo': {} }, { uid: 'u-novo', isAnonymous: true, displayName: 'Nina' });
  await expect(page.locator('#view')).toContainText('se sair, não dá mais pra mudar sua resposta');
  await pediu(page).click();
  await expect(page.getByRole('button', { name: 'Entrar só neste jogo' })).toBeVisible();
});

for (const LEITURA of ['cache', 'erro'])
  test(`termos: falha de rede (${LEITURA}) não bloqueia, e pede na próxima vez com conexão`, async ({ page }) => {
    await poe(page, { LEITURA });
    await abreNuvem(page, '/', banco(), BIA);
    if (LEITURA === 'cache') await naAgenda(page); // com 'erro' a lista de grupos não veio: segue sem grupo, como já era
    else await page.waitForFunction(() => window.QF_CLOUD && QF_CLOUD.status === 'noGroup');
    await expect(pediu(page)).toHaveCount(0);
    expect(await aceites(page)).toEqual([]);
    await poe(page, { LEITURA: '' });
    await page.reload();
    await expect(pediu(page)).toBeVisible();
  });

test('termos: quem voltou do Google pra excluir a conta não precisa aceitar', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('quemfica.excluir', '1'));
  await abreNuvem(page, '/', banco(), BIA);
  await expect(sheet(page).getByRole('heading', { name: 'Excluir minha conta' })).toBeVisible();
  expect(await aceites(page)).toEqual([]);
});

test('termos: sem conta não pede nada, e Agora não dispensa o aceite', async ({ page }) => {
  await abreNuvem(page, '/', banco());
  await page.waitForFunction(() => window.QF_CLOUD && QF_CLOUD.status === 'signedOut');
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expect(pediu(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Ver com um exemplo' }).click();
  await sheet(page).getByRole('button', { name: 'Carregar' }).click();
  await expect(page.locator('.ecard')).toHaveCount(1);
  await page.locator('.entrar').click();
  await expect(caixa(page)).toBeVisible();
  await page.getByRole('button', { name: 'Agora não' }).click();
  await expect(page.locator('.ecard')).toHaveCount(1);
});

test('termos: a página abre pelo app, tem a mesma versão do código e cabe no celular', async ({ page }) => {
  await abre(page);
  await page.locator('[data-act="tab:galera"]').click();
  await page.locator('[data-act="grpseg:ajustes"]').click();
  await page.getByRole('link', { name: 'Termos de uso' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Termos de uso');
  await expect(page.locator('time')).toHaveAttribute('datetime', TERMOS);
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const href of await page.locator('a[href*="#"]').evaluateAll(l => l.map(a => a.getAttribute('href')))) {
    await page.goto(href);
    await expect(page.locator('#' + href.split('#')[1])).toBeVisible();
  }
});

test('termos: sem internet, /termos abre os termos e não troca a cópia guardada do app', async ({ page, context }) => {
  await page.goto('/termos');
  await page.evaluate(async () => { await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })); });
  await page.reload(); // com internet, passando pelo service worker
  await context.setOffline(true);
  await page.goto('/termos');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Termos de uso');
  await page.goto('/');
  await expect(page.locator('#app')).toBeVisible();
});

/* ---------- endereço do jogo ---------- */
const COM_RUA = { ...DADOS, evs: [{ ...jogo('emeu', 'Racha da Bia', 4, 'u-eu'), loc: 'Quadra da praça', addr: 'Rua A, 10 https://maps.app.goo.gl/AbC123' }, jogo('eorg', 'Vôlei do Org', 6)] };

test('endereço: no grupo, o convite leva só o local; quem abre o jogo vê o endereço', async ({ page }) => {
  await abre(page, true, COM_RUA);
  await page.getByRole('button', { name: /Racha da Bia/ }).click();
  await expect(page.locator('.addr')).toContainText('Rua A, 10');
  await expect(page.getByRole('link', { name: 'Abrir no mapa' })).toHaveAttribute('href', 'https://maps.app.goo.gl/AbC123');
  await page.getByRole('button', { name: 'Convidar a galera' }).click();
  const zap = decodeURIComponent(await sheet(page).getByRole('link', { name: 'Enviar no WhatsApp' }).getAttribute('href'));
  for (const t of [zap, await page.locator('.bubble').textContent()]) {
    expect(t).toContain('Quadra da praça');
    expect(t).toContain('Confirme e veja o endereço no app: https://exemplo/?c=x&j=emeu');
    expect(t).not.toMatch(/Rua A|maps/);
  }
  await expect(sheet(page)).toContainText('O endereço não vai na mensagem: só quem entra vê.');
  await sheet(page).getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: '← Jogos' }).click();
  await page.getByRole('button', { name: /Vôlei do Org/ }).click(); // sem endereço, não promete nenhum
  await page.getByRole('button', { name: 'Convidar a galera' }).click();
  await expect(page.locator('.bubble')).toContainText('Confirme no app: https://exemplo');
});

test('endereço: quem só joga também acha fácil, com o aviso do grupo no campo', async ({ page }) => {
  await abre(page, false, COM_RUA);
  await page.getByRole('button', { name: /Racha da Bia/ }).click();
  await expect(page.getByRole('link', { name: 'Abrir no mapa' })).toBeInViewport();
  await page.getByRole('button', { name: 'Editar jogo' }).click();
  await expect(page.locator('#evf .dica').first()).toContainText('evite o de casa: todo o grupo vê.');
});

for (const adm of [true, false])
  test(`endereço de jogo antigo: ${adm ? 'quem organiza apaga no banco, sem mexer no resto' : 'quem só joga não grava nada'}`, async ({ page }) => {
    const velho = { ...jogo('evelho', 'Velho', 4), rep: false, date: '2020-01-01', addr: 'Rua A, 10', pix: 'a@b.co' }, semanal = { ...jogo('esem', 'Semanal', 4), addr: 'Rua B, 20' };
    const admins = adm ? ['u-org', 'u-eu'] : ['u-org'], dados = { ...DADOS, evs: [velho, semanal] };
    const g = { nome: 'Vôlei', dono: 'u-org', admins, membros: ['u-org', 'u-eu'], perfis: { 'u-org': { nome: 'Org', pid: 1 }, 'u-eu': { nome: 'Bia', pid: 2 } }, convite: 'x', dados };
    await abreNuvem(page, '/', { 'usuarios/u-eu': { grupos: ['g1'], atual: 'g1', nomes: { g1: 'Vôlei' }, termos: { v: TERMOS } }, 'grupos/g1': g }, { uid: 'u-eu', displayName: 'Bia', email: '' });
    await expect(page.locator('.ecard')).toHaveCount(2);
    const gravou = await page.evaluate(() => GRAVOU.filter(x => x[0] === 'transacao'));
    if (adm) expect(gravou[0]).toEqual(['transacao', 'grupos/g1', { 'dados.evs': [{ ...velho, addr: '' }, semanal] }]);
    else expect(gravou).toEqual([]);
  });

/* ---------- Pix de jogo que já passou ---------- */
const PAGO = { ...jogo('epago', 'Pago', 4), rep: false, date: '2026-12-09', pay: 'per', val: 10, pix: 'a@b.co', pixn: 'Ana', pixc: 'Natal' };
const VAI = { r: { 1: { s: 'vai', at: 1 }, 2: { s: 'vai', at: 2 } } }, TODOS = { 1: 'ok', 2: 'ok' };
const MENSAL = { ...PAGO, pay: 'mensal', mval: 60 };
for (const [nome, ev, pres, some, adm = true, players = DADOS.players] of [
  ['todos pagos: apaga', { ...PAGO, paid: TODOS }, VAI, true],
  ['quem só joga não apaga', { ...PAGO, paid: TODOS }, VAI, false, false],
  ['falta um pagar: fica', { ...PAGO, paid: { 1: 'ok' } }, VAI, false],
  ['"avisou que pagou" não conta', { ...PAGO, paid: { 1: 'ok' } }, { r: { ...VAI.r, 2: { s: 'vai', at: 2, pg: 1 } } }, false],
  ['visitante que saiu da lista sem pagar: fica', { ...PAGO, paid: TODOS }, { r: { ...VAI.r, 3: { s: 'vai', at: 3 } } }, false],
  ['visitante que saiu da lista e pagou: apaga', { ...PAGO, paid: { ...TODOS, 3: 'ok' } }, { r: { ...VAI.r, 3: { s: 'vai', at: 3 } } }, true],
  ['ninguém confirmou: espera os 30 dias', { ...PAGO, paid: TODOS }, null, false],
  ['no dia do jogo: fica', { ...PAGO, date: '2026-12-10', paid: TODOS }, VAI, false],
  ['toda semana: fica', { ...PAGO, rep: true, date: '2026-01-01', paid: TODOS }, VAI, false],
  ['29 dias, falta pagar: fica', { ...PAGO, date: '2026-11-11' }, VAI, false],
  ['30 dias, mesmo faltando pagar: apaga', { ...PAGO, date: '2026-11-10' }, VAI, true],
  ['mensalista em dia e avulso pago: apaga', { ...MENSAL, paid: { 2: 'ok' } }, VAI, true, true, [{ ...jog(1, 'Org'), mensal: true }, jog(2, 'Bia')]],
  ['mensalista atrasado: fica', { ...MENSAL, paid: { 2: 'ok' } }, VAI, false, true, [{ ...jog(1, 'Org'), mensal: true, mok: false }, jog(2, 'Bia')]],
])
  test(`Pix de jogo antigo: ${nome}`, async ({ page }) => {
    const outro = { ...jogo('eoutro', 'Outro', 4), pay: 'per', val: 5, pix: 'c@d.co', pixn: 'Bia', pixc: 'Natal' };
    const g = { nome: 'Vôlei', dono: 'u-org', admins: adm ? ['u-org', 'u-eu'] : ['u-org'], membros: ['u-org', 'u-eu'], perfis: { 'u-org': { nome: 'Org', pid: 1 }, 'u-eu': { nome: 'Bia', pid: 2 } }, convite: 'x', dados: { ...DADOS, players, evs: [ev, outro] } };
    await page.clock.setFixedTime(QUINTA);
    await abreNuvem(page, '/', { 'usuarios/u-eu': { grupos: ['g1'], atual: 'g1', nomes: { g1: 'Vôlei' }, termos: { v: TERMOS } }, 'grupos/g1': g, ...(pres ? { [`grupos/g1/presencas/epago@${ev.date}`]: pres } : {}) }, { uid: 'u-eu', displayName: 'Bia', email: '' });
    await expect(page.locator('.ecard')).toHaveCount(2);
    await page.waitForTimeout(100); // dá tempo da limpeza, pra valer também quando nada deve sair
    const gravou = await page.evaluate(() => GRAVOU.filter(x => x[0] === 'transacao'));
    expect(gravou).toEqual(some ? [['transacao', 'grupos/g1', { 'dados.evs': [{ ...ev, pix: '', pixn: '', pixc: '' }, outro] }]] : []);
  });

test('Pix: o campo avisa que o grupo vê a chave', async ({ page }) => {
  await abre(page, false, { ...DADOS, evs: [{ ...DADOS.evs[0], pay: 'per', val: 5 }] });
  await page.getByRole('button', { name: /Racha da Bia/ }).click();
  await page.getByRole('button', { name: 'Editar jogo' }).click();
  await expect(page.locator('.cpix .dica')).toContainText('O grupo todo pode ver a chave. A aleatória é a mais discreta: não mostra CPF, celular nem e-mail.');
});
