// Testes das regras do Firestore no emulador (precisa de Java instalado, ver docs/FIREBASE.md): npm run test:regras
// Sem dependências: fala com o emulador por REST, com token sem assinatura (só o emulador aceita).
// Cada teste usa um grupo próprio, então podem rodar juntos.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const BASE = 'projects/demo-quemfica/databases/(default)/documents', URL_ = `http://${HOST}/v1/${BASE}`;
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = uid => {
  if (uid === 'owner') return 'owner'; // ignora as regras: só pra preparar e conferir
  const iat = Math.floor(Date.now() / 1000);
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'https://securetoken.google.com/demo-quemfica', aud: 'demo-quemfica', sub: uid, user_id: uid, iat, exp: iat + 3600,
    firebase: { sign_in_provider: uid.startsWith('anon') ? 'anonymous' : 'google.com', identities: {} } })}.`;
};
const enc = v => v === null ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'string' ? { stringValue: v }
  : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: encF(v) } };
const encF = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
/* escritas: [caminho, dados] grava o documento inteiro; [caminho, null] apaga */
async function commit(uid, ...ws) {
  const writes = ws.map(([p, d]) => d ? { update: { name: `${BASE}/${p}`, fields: encF(d) } } : { delete: `${BASE}/${p}` });
  const r = await fetch(`${URL_}:commit`, { method: 'POST', headers: { Authorization: `Bearer ${token(uid)}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ writes }) });
  return { ok: r.ok, status: r.status, txt: r.ok ? '' : await r.text() };
}
const pode = async (uid, ...ws) => { const r = await commit(uid, ...ws); assert.ok(r.ok, `devia deixar (${uid}): ${r.txt}`); };
const nega = async (uid, ...ws) => { const r = await commit(uid, ...ws); assert.equal(r.status, 403, `devia negar (${uid}), veio ${r.status} ${r.txt}`);
  assert.doesNotMatch(r.txt, /maximum of \d+ expressions/i, 'negou por estourar o limite de expressões, não pela regra'); };
const le = async (uid, p) => (await fetch(`${URL_}/${p}`, { headers: { Authorization: `Bearer ${token(uid)}` } })).status;

const dia = n => new Date(Date.now() - 3 * 36e5 + n * 864e5).toISOString().slice(0, 10); // hoje em Brasília + n dias
const HOJE = dia(0);
const jog = (id, n) => ({ id, n, l: 3, p: '', g: '', fx: false, mensal: false, mok: true, furos: 0 });
const jogo = (id, by) => ({ id, n: 'Racha', sp: 'volei', rep: true, dow: 4, date: HOJE, t: '19:00', f: '21:00', loc: 'Quadra', addr: '', vagas: 0, pay: 'free', val: 0, mval: 0, prazo: 6, min: 4, paid: {}, ...(by ? { by } : {}) });
const GRANDE = 'x'.repeat(700_000);
const lance = (id, x) => ({ id, m: 2, sp: 'volei', d: HOJE, side: 'a', k: 'pt', v: 1, sc: 1, pid: null, t: '10:00', jg: 'e1', ...x });
const partida = (m, x) => ({ m, sp: 'volei', a: [1], b: [2], sa: 25, sb: 20, w: 'a', q: [3], d: HOJE, t: '10:00', jg: 'e1', ...x });

let n = 0;
/* org = organizador (jogador 1), bia = membro (2), novo = membro sem nome na lista, anon-ze = visitante marcando o placar (3); jogador 4 está livre */
async function grupo(mais = {}) {
  const gid = `g${process.pid}x${++n}`, g = {
    nome: 'Vôlei', dono: 'org', admins: ['org'], membros: ['org', 'bia', 'novo', 'anon-ze'], convite: 'tok' + gid, marcador: 'anon-ze', marcadorEm: 1,
    perfis: { org: { nome: 'Org', foto: '', pid: 1 }, bia: { nome: 'Bia', foto: '', pid: 2 }, novo: { nome: 'Novo', foto: '', pid: null }, 'anon-ze': { nome: 'Zé', foto: '', pid: 3, semConta: true, visitante: true, jogo: 'e1' } },
    dados: { players: [jog(1, 'Org'), jog(2, 'Bia'), jog(3, 'Zé'), jog(4, 'Livre')], nid: 5, evs: [jogo('e1'), jogo('ebia', 'bia')], present: [1, 2, 3], A: [1], B: [2], Q: [3], st: { a: 0, b: 0 }, m: 2, clk: { left: 0, run: false, at: 0 } }, ...mais };
  await pode('owner', [`grupos/${gid}`, g], [`convites/${g.convite}`, { gid, nome: g.nome }]);
  return { gid, g, p: `grupos/${gid}`, dias: `grupos/${gid}/dias` };
}
const comPerfil = (g, uid, x) => ({ ...g, perfis: { ...g.perfis, [uid]: { ...g.perfis[uid], ...x } } });
const comDados = (g, x) => ({ ...g, dados: { ...g.dados, ...x } });

test('dias: quem marca o placar grava o jogo de hoje', async () => {
  const { dias } = await grupo(), d = `${dias}/${HOJE}`, L = [lance(1), lance(2)];
  await pode('anon-ze', [d, { ev: [L[0]], h: [] }]);
  await pode('anon-ze', [d, { ev: L, h: [] }]);
  await pode('anon-ze', [d, { ev: [L[0], lance(2, { pid: 1 })], h: [] }]); // quem fez o ponto
  await pode('anon-ze', [d, { ev: [L[0]], h: [] }]); // desfazer
  await pode('anon-ze', [d, { ev: [lance(1, { side: null, k: 'def', sc: 0, pid: 3 })], h: [] }]);
  await pode('anon-ze', [d, { ev: [L[0]], h: [partida(2)] }]);
  await pode('anon-ze', [d, { ev: [L[0]], h: [partida(3, { u: 'set', sa: 2, sb: 1 }), partida(2)] }]);
});
test('dias: quem marca o placar não apaga nem mexe no histórico', async () => {
  const { dias } = await grupo(), hoje = `${dias}/${HOJE}`, velho = `${dias}/${dia(-7)}`, V = { ev: [], h: [partida(1, { d: dia(-7) })] }, H = { ev: [lance(1)], h: [partida(1)] };
  await pode('owner', [velho, V], [hoje, H]);
  await nega('anon-ze', [velho, null]);
  await nega('anon-ze', [hoje, null]);
  await nega('anon-ze', [velho, { ev: [], h: [] }]);
  await nega('anon-ze', [`${dias}/${dia(-30)}`, { ev: [], h: [] }]);
  await nega('anon-ze', [`${dias}/lixo`, { ev: [], h: [] }]);
  await nega('anon-ze', [`${dias}/${dia(5)}`, { ev: [], h: [] }]);
  await nega('anon-ze', [hoje, { ...H, h: [] }]);
  await nega('anon-ze', [hoje, { ...H, h: [partida(1, { w: 'b' })] }]);
  await nega('bia', [hoje, { ev: [], h: H.h }]); // membro que não está marcando
  await pode('org', [hoje, { ev: [], h: [] }]);
  await pode('org', [velho, null]);
});
test('dias: quem marca o placar tira no máximo um lance por gravação', async () => {
  const { dias } = await grupo(), d = `${dias}/${HOJE}`, L = [1, 2, 3, 4].map(i => lance(i)), h = [partida(1)], quem = lance(3, { pid: 1 });
  await pode('owner', [d, { ev: L, h }]);
  await nega('anon-ze', [d, { ev: [], h }]);
  await nega('anon-ze', [d, { ev: L.slice(0, 2), h }]);
  await nega('anon-ze', [d, { ev: [L[0], L[1], lance(5)], h }]); // saem dois, entra um
  await nega('anon-ze', [d, { ev: [], h: [partida(2), ...h] }]); // junto com o fim da partida
  await nega('anon-ze', [d, { ev: [L[0], L[0], L[0], L[0]], h }]);
  // fila de gravações feitas sem internet: chegam uma a uma, na ordem
  for (const ev of [L.slice(0, 3), [L[0], L[1], quem], [L[0], quem], [L[0], quem, lance(5)], [L[0], quem, lance(5, { pid: 3 })], [quem, lance(5, { pid: 3 })]])
    await pode('anon-ze', [d, { ev, h }]);
  await pode('anon-ze', [d, { ev: [quem, lance(5, { pid: 3 })], h: [partida(2), ...h] }]);
  await pode('owner', [d, { ev: [L[0]], h: [] }]);
  await pode('anon-ze', [d, { ev: [L[1]], h: [] }]); // desfez o único lance do dia (o app não grava) e marcou outro
  await pode('anon-ze', [d, { ev: [], h: [] }]);
  const muitos = Array.from({ length: 600 }, (_, i) => lance(i + 1, { m: 1 + Math.floor(i / 50) }));
  await pode('owner', [d, { ev: muitos, h }]);
  await nega('anon-ze', [d, { ev: muitos.slice(2), h }]);
  await pode('anon-ze', [d, { ev: muitos.slice(0, -1), h }]);
  await pode('org', [d, { ev: [], h: [] }]); // organizador zera tudo de uma vez
});
test('dias: só entra partida e lance no formato certo', async () => {
  const { dias } = await grupo(), d = `${dias}/${HOJE}`, x = '"><img src=x>';
  for (const h of [partida(2, { t: x }), partida(2, { t: GRANDE }), partida(2, { sa: x }), partida(2, { u: x }), partida(2, { w: x }), partida(2, { a: [x] }), partida(2, { d: dia(-7) }), partida(2, { lixo: 1 }), partida(2, { sp: 'xadrez' }), x])
    await nega('anon-ze', [d, { ev: [], h: [h] }]);
  for (const e of [lance(1, { t: x }), lance(1, { k: x }), lance(1, { side: x }), lance(1, { v: x }), lance(1, { pid: x }), lance(1, { lixo: 1 }), lance(1, { sp: 'xadrez' }), x])
    await nega('anon-ze', [d, { ev: [e], h: [] }]);
  await nega('anon-ze', [d, { ev: [], h: [], lixo: GRANDE }]);
});
test('placar: a partida em andamento só aceita números e quem já está no jogo', async () => {
  const { p, g } = await grupo();
  await pode('anon-ze', [p, comDados(g, { A: [1], B: [3], Q: [2], st: { a: 1, b: 0 }, m: 3, clk: { left: 12.5, run: true, at: Date.now() } })]);
  for (const x of [{ A: ['"><img>'] }, { Q: [99] }, { st: { a: GRANDE, b: 0 } }, { m: 'x' }, { clk: { left: 'x', run: false, at: 0 } }, { clk: { left: 0, run: false, at: 0, lixo: GRANDE } }, { nid: 9 }])
    await nega('anon-ze', [p, comDados(g, x)]);
  await pode('owner', [p, g]);
  await pode('bia', [p, { ...g, marcador: 'bia', marcadorEm: Date.now() }]);
  await nega('bia', [p, { ...g, marcador: 'bia', marcadorEm: GRANDE }]);
});

test('perfil: ninguém assume o jogador de outra pessoa', async () => {
  const { p, g } = await grupo();
  await nega('bia', [p, comPerfil(g, 'bia', { pid: 1 })]); // de outra conta
  await nega('bia', [p, comPerfil(g, 'bia', { pid: 4 })]); // livre, mas já tem um: quem troca é o organizador
  await nega('bia', [p, comPerfil(g, 'bia', { pid: null })]);
  await nega('novo', [p, comPerfil(g, 'novo', { pid: 1 })]);
  await nega('novo', [p, comPerfil(g, 'novo', { pid: '1' })]);
  await nega('novo', [p, comPerfil(g, 'novo', { pid: 5 })]); // número que ainda não é de ninguém
  await pode('org', [p, comPerfil(g, 'bia', { pid: 4 })]);
  await pode('owner', [p, g]);
  await pode('novo', [p, comPerfil(g, 'novo', { pid: 4 })]);
});
test('perfil: grupo cheio ainda consegue achar o próprio nome, e o do último da lista é protegido', async () => {
  const mk = q => { const m = ['org', 'novo', ...Array.from({ length: q - 2 }, (_, i) => 'u' + i)];
    return { membros: m, marcador: null, perfis: Object.fromEntries(m.map((u, i) => [u, { nome: u, foto: '', pid: u === 'novo' ? null : i + 1 }])),
      dados: { players: [], nid: 500, evs: [], present: [], A: [], B: [], Q: [], st: { a: 0, b: 0 }, m: 1, clk: { left: 0, run: false, at: 0 } } }; };
  const { p, g } = await grupo(mk(50));
  await nega('novo', [p, comPerfil(g, 'novo', { pid: 50 })]);
  await pode('novo', [p, comPerfil(g, 'novo', { pid: 400, esp: { volei: { p: 'Líbero', fx: false } } })]);
  const G = await grupo(mk(51)); // acima do limite: só o organizador liga
  await nega('novo', [G.p, comPerfil(G.g, 'novo', { pid: 400 })]);
  await pode('org', [G.p, comPerfil(G.g, 'novo', { pid: 400 })]);
});
test('perfil: tem campos e tamanho limitados', async () => {
  const { p, g } = await grupo(), esp = Object.fromEntries(['volei', 'futebol', 'basquete', 'futevolei'].map(k => [k, { p: 'Levantadora', fx: true }]));
  await pode('bia', [p, comPerfil(g, 'bia', { apelido: 'Bibi', esp })]);
  await pode('owner', [p, g]);
  for (const x of [{ lixo: 1 }, { nome: GRANDE }, { foto: GRANDE }, { apelido: GRANDE }, { jogo: GRANDE }, { esp: { volei: { p: GRANDE, fx: false } } }, { esp: { lixo: GRANDE } }, { esp: GRANDE }, { visitante: GRANDE }, { semConta: GRANDE }])
    await nega('bia', [p, comPerfil(g, 'bia', x)]);
  await nega('bia', [p, comPerfil(g, 'org', { nome: 'x' })]);
  await nega('anon-ze', [p, comPerfil(g, 'anon-ze', { visitante: false })]);
});
test('lista: quem não está nela se acrescenta uma vez', async () => {
  const { p, g } = await grupo();
  const entra = (uid, x) => comPerfil(comDados(g, { players: [...g.dados.players, { ...jog(5, 'Novo'), ...x }], nid: 6 }), uid, { pid: 5 });
  await nega('bia', [p, entra('bia')]);
  await nega('novo', [p, entra('novo', { l: 5 })]);
  await pode('novo', [p, entra('novo')]);
});

test('convite: não pode ser apontado pra outro grupo', async () => {
  const { gid, g } = await grupo(), c = `convites/${g.convite}`;
  const mau = await grupo({ dono: 'mau', admins: ['mau'], membros: ['mau'], perfis: { mau: { nome: 'Mau', foto: '', pid: null } } });
  await nega('mau', [c, { gid: mau.gid, nome: 'Vôlei' }]);
  await nega('org', [c, { gid: mau.gid, nome: 'Vôlei' }]);
  await nega('mau', [c, null]);
  await nega('bia', [c, { gid, nome: 'Outro' }]);
  await pode('org', [c, { gid, nome: 'Vôlei novo' }]);
});
test('convite: quem foi tirado não volta com o link antigo', async () => {
  const { gid, g, p } = await grupo(), { bia, ...perfis } = g.perfis, tira = u => u !== 'bia';
  const depois = { ...g, membros: g.membros.filter(tira), perfis, convite: 'novo' + gid };
  await pode('org', [p, depois], [`convites/novo${gid}`, { gid, nome: g.nome }]); // o que o removeMember grava
  await pode('org', [`convites/${g.convite}`, { gid, desativado: true }]);
  const volta = tok => ({ ...depois, membros: [...depois.membros, 'bia'], perfis: { ...perfis, bia: { nome: 'Bia', foto: '', pid: null } }, ultimoConvite: tok });
  await nega('bia', [p, volta(g.convite)]);
  await pode('bia', [p, volta('novo' + gid)]);
});
test('convite: trocado fica desativado e o código não serve pra mais ninguém', async () => {
  const { gid, g, p } = await grupo(), velho = `convites/${g.convite}`, tok = 'novo' + gid, novo = `convites/${tok}`, off = { gid, desativado: true };
  const mau = await grupo({ dono: 'mau', admins: ['mau'], membros: ['mau'], perfis: { mau: { nome: 'Mau', foto: '', pid: null } } });
  assert.equal(await le('fora', velho), 200);
  await nega('bia', [velho, off]);
  await nega('mau', [velho, off]);
  await nega('org', [velho, { ...off, nome: g.nome }]);
  await nega('org', [velho, { gid, desativado: false }]);
  await pode('org', [p, { ...g, convite: tok }], [novo, { gid, nome: g.nome }], [velho, off]); // o que o trocaConvite grava
  assert.equal(await le('fora', velho), 403);
  assert.equal(await le('fora', novo), 200);
  for (const [uid, x] of [['org', gid], ['mau', mau.gid]]) {
    await nega(uid, [velho, { gid: x, nome: 'Vôlei' }]);
    await nega(uid, [velho, null]);
  }
  await nega('org', [p, { ...g, convite: g.convite }]); // o grupo também não volta pro código antigo
  await nega('mau', [mau.p, { ...mau.g, convite: g.convite }]);
  await pode('org', [p, { ...g, convite: tok + '2' }], [`convites/${tok}2`, { gid, nome: g.nome }], [velho, off]); // outro organizador, com a tela atrasada
  assert.equal(await le('fora', novo), 403);
});
test('convite: versão antiga do app e grupo excluído não deixam o código livre', async () => {
  const { gid, g, p } = await grupo(), velho = `convites/${g.convite}`, tok = 'novo' + gid, novo = `convites/${tok}`;
  await pode('org', [p, { ...g, convite: tok }], [novo, { gid, nome: g.nome }]); // versão antiga: troca e depois tenta apagar
  await nega('org', [velho, null]);
  assert.equal(await le('fora', velho), 403);
  await pode('org', [p, null]);
  assert.equal(await le('fora', novo), 403);
  const meu = convite => ({ ...g, dono: 'mau', admins: ['mau'], membros: ['mau'], perfis: { mau: { nome: 'Mau', foto: '', pid: null } }, convite });
  await nega('mau', [novo, { gid, nome: 'Outro' }]);
  await nega('mau', [p, meu(tok)]); // mesmo id de grupo, convite que já existia
  await pode('mau', [`${p}b`, meu('outro' + gid)]); // criar grupo segue normal
  await pode('mau', [`convites/outro${gid}`, { gid: gid + 'b', nome: 'Outro' }]);
  assert.equal(await le('fora', `convites/outro${gid}`), 200);
});
test('entrar e sair do grupo', async () => {
  const { g, p } = await grupo();
  const entra = (uid, x) => ({ ...g, membros: [...g.membros, uid], perfis: { ...g.perfis, [uid]: { nome: 'Eu', foto: '', pid: null, ...x } }, ultimoConvite: g.convite });
  await nega('eu', [p, entra('eu', { pid: 1 })]); // já entrar como outra pessoa
  await nega('eu', [p, entra('eu', { lixo: GRANDE })]);
  await nega('anon-eu', [p, entra('anon-eu')]); // sem conta só entra como visitante
  await pode('anon-eu', [p, entra('anon-eu', { semConta: true, visitante: true, jogo: 'e1', apelido: 'Eu' })]);
  await pode('owner', [p, g]);
  const { bia, ...perfis } = g.perfis, membros = g.membros.filter(u => u !== 'bia');
  await nega('bia', [p, { ...g, membros, perfis: { ...perfis, bia: { lixo: GRANDE } } }]);
  await pode('bia', [p, { ...g, membros, perfis }]);
  assert.equal(await le('bia', p), 403);
  assert.equal(await le('novo', p), 200);
});

/* exclusão de conta: o que o deleteAccount (web/cloud.js) grava */
const semEu = (g, eu, x) => { const { [eu]: _, ...perfis } = g.perfis; return { ...g, membros: g.membros.filter(u => u !== eu), admins: g.admins.filter(u => u !== eu), perfis, ...x }; };
const semJogador = (g, i) => ({ dados: { ...g.dados, players: g.dados.players.filter((_, j) => j !== i) }, jogadorPos: i });
test('excluir conta: quem sai tira só o próprio nome da lista', async () => {
  const { g, p } = await grupo(), k = `${p}/presencas/e1@${HOJE}`, vai = { s: 'vai', at: 1 };
  await nega('bia', [p, semEu(g, 'bia', semJogador(g, 0))]); // o nome de outra pessoa
  await nega('bia', [p, semEu(g, 'bia', { ...semJogador(g, 0), jogadorPos: 1 })]);
  await nega('bia', [p, semEu(g, 'bia', { dados: { ...g.dados, players: [] }, jogadorPos: 1 })]);
  await nega('bia', [p, semEu(g, 'bia', { ...semJogador(g, 1), dados: { ...g.dados, players: g.dados.players.filter(j => j.id !== 2), evs: [] } })]);
  await nega('bia', [p, { ...g, ...semJogador(g, 1) }]); // tirar o nome sem sair do grupo
  await nega('novo', [p, semEu(g, 'novo', semJogador(g, 3))]); // não está ligado a nenhum nome
  await pode('owner', [k, { r: { 1: vai, 2: vai } }]);
  await nega('bia', [k, { r: { 2: vai } }]);
  await pode('bia', [k, { r: { 1: vai } }]);
  await nega('bia', [p, semEu(g, 'bia', semJogador(g, 1))]); // sem ficar em excluidos
  await pode('bia', [p, semEu(g, 'bia', { ...semJogador(g, 1), excluidos: ['bia'] })]);
  assert.equal(await le('bia', p), 403);
  await pode('owner', [p, g]);
  await pode('anon-ze', [p, semEu(g, 'anon-ze', { ...semJogador(g, 2), excluidos: ['anon-ze'] })]);
});
test('excluir conta: só o dono passa o grupo, saindo dele, pra quem é do grupo e tem conta', async () => {
  const b0 = (await grupo()).g, { g, p } = await grupo({ admins: ['org', 'bia'], perfis: { ...b0.perfis, vis: { nome: 'Vis', foto: '', pid: null, visitante: true } }, membros: [...b0.membros, 'vis'] });
  const passa = (pra, x) => semEu(g, 'org', { ...semJogador(g, 0), dono: pra, admins: [...new Set(['bia', pra])], ...x });
  await nega('bia', [p, { ...g, dono: 'bia' }]); // organizador não toma o grupo
  await nega('bia', [p, passa('bia')]);
  await nega('novo', [p, passa('novo')]);
  await nega('org', [p, { ...g, dono: 'bia' }]); // passar sem sair
  await nega('org', [p, semEu(g, 'org')]); // sair sem passar
  await nega('org', [p, passa('fora')]);
  await nega('org', [p, passa('fora', { membros: [...g.membros.filter(u => u !== 'org'), 'fora'] })]);
  await nega('org', [p, passa('anon-ze')]);
  await nega('org', [p, passa('vis')]);
  await nega('org', [p, passa('novo', { admins: ['bia'] })]);
  await nega('org', [p, passa('novo', { admins: ['bia', 'novo', 'org'] })]);
  await pode('org', [p, passa('novo')]);
  assert.equal(await le('org', p), 403);
  await pode('novo', [p, passa('novo', { nome: 'Agora é meu' })]);
  await nega('bia', [p, null]);
  await pode('novo', [p, null]);
});
test('excluir conta: dono apaga o grupo inteiro', async () => {
  const { gid, g, p, dias } = await grupo(), c = `convites/${g.convite}`;
  await pode('owner', [`${dias}/${HOJE}`, { ev: [], h: [] }], [`${p}/presencas/e1@${HOJE}`, { r: {} }]);
  await pode('org', [p, { ...g, membros: ['org'], admins: ['org'], perfis: { org: { nome: '', foto: '', pid: null } } }], [c, { gid, desativado: true }]);
  assert.equal(await le('bia', p), 403);
  await pode('org', [`${dias}/${HOJE}`, null], [`${p}/presencas/e1@${HOJE}`, null]);
  await pode('org', [p, null]);
  assert.equal(await le('fora', c), 403);
});

test('jogo: membro cria e mexe só no próprio, com campos limitados', async () => {
  const { g, p } = await grupo(), [e1, eb] = g.dados.evs, evs = (l, jogoPos) => ({ ...comDados(g, { evs: l }), ...(jogoPos === undefined ? {} : { jogoPos }) });
  await pode('novo', [p, evs([e1, eb, jogo('enovo_novo', 'novo')])]);
  for (const sp of ['futebol', 'basquete', 'futevolei']) {
    await pode('owner', [p, g]);
    await pode('novo', [p, evs([e1, eb, { ...jogo('enovo_novo', 'novo'), sp }])]);
  }
  await pode('owner', [p, g]);
  await nega('anon-ze', [p, evs([e1, eb, jogo('ez_anon-ze', 'anon-ze')])]);
  for (const x of [{ id: 'e"><img>' }, { t: GRANDE }, { f: '"><img>' }, { min: '"><img>' }, { date: GRANDE }, { paid: { 1: GRANDE } }, { sp: GRANDE }, { sp: 'xadrez' }, { vagas: GRANDE }, { rep: GRANDE }])
    await nega('novo', [p, evs([e1, eb, { ...jogo('enovo_novo', 'novo'), ...x }])]);
  await nega('bia', [p, evs([{ ...e1, n: 'Meu' }, eb], 0)]);
  await nega('bia', [p, evs([e1, { ...eb, t: GRANDE }], 1)]);
  await nega('bia', [p, evs([e1, { ...eb, sp: 'xadrez' }], 1)]);
  await nega('bia', [p, evs([e1, { ...eb, cx: [GRANDE] }], 1)]);
  await nega('bia', [p, evs([e1, { ...eb, paid: { 2: 'ok' } }], 1)]);
  await pode('bia', [p, evs([e1, { ...eb, n: 'Outro', t: '20:00', cx: [HOJE], pay: 'per', val: 12.5, pix: 'a@b.c', pixn: 'Bia', pixc: 'Fortaleza' }], 1)]);
  await pode('bia', [p, evs([e1], 1)]);
  const outro = jogo('ebia2', 'bia'), G = comDados(g, { evs: [eb, e1, outro] }); // primeiro e último da lista
  await pode('owner', [p, G]);
  await pode('bia', [p, { ...comDados(g, { evs: [{ ...eb, n: 'X' }, e1, outro] }), jogoPos: 0 }]);
  await pode('bia', [p, { ...comDados(g, { evs: [e1, outro] }), jogoPos: 0 }]);
  await nega('bia', [p, { ...comDados(g, { evs: [outro] }), jogoPos: 0 }]);
});
test('presença: cada um só a própria, e pequena', async () => {
  const { p } = await grupo(), k = `${p}/presencas/e1@${HOJE}`, vai = { s: 'vai', at: Date.now() };
  await pode('bia', [k, { r: { 2: vai } }]);
  await nega('bia', [k, { r: { 1: vai, 2: vai } }]);
  await nega('bia', [k, { r: { 2: { ...vai, lixo: GRANDE } } }]);
  await nega('bia', [k, { r: { 2: { s: GRANDE, at: 1 } } }]);
  await pode('anon-ze', [k, { r: { 2: vai, 3: { s: 'nao', at: 1, pg: 1 } } }]);
  await pode('anon-ze', [k, { r: { 2: vai } }]);
  await nega('novo', [k, { r: { 2: vai, 4: vai } }]);
});

test('saída: organizador sai também da lista de quem organiza, membro comum sai como sempre', async () => {
  const { g, p } = await grupo(), { bia, ...perfisSemBia } = g.perfis;
  const doisAdm = { ...g, admins: ['org', 'bia'] };
  const semBia = { ...g, admins: ['org'], membros: g.membros.filter(x => x !== 'bia'), perfis: perfisSemBia };
  await pode('org', [p, doisAdm]);
  await pode('bia', [p, semBia]); // organizadora
  await nega('bia', [p, { ...semBia, nome: 'Outro' }]); // já não manda no grupo
  const outro = await grupo();
  await pode('bia', [outro.p, { ...semBia, convite: outro.g.convite }]); // membro comum: admins não muda
});

test('ex-organizador que ficou em admins não lê nem grava nada', async () => {
  const { g, p, dias } = await grupo(), { bia, ...perfis } = g.perfis;
  const antigo = { ...g, admins: ['org', 'bia'], membros: g.membros.filter(x => x !== 'bia'), perfis };
  await pode('owner', [p, antigo]);
  assert.equal(await le('bia', p), 403);
  await nega('bia', [p, { ...antigo, nome: 'Outro' }]);
  await nega('bia', [p, { ...antigo, membros: [...antigo.membros, 'bia'] }]); // nem se põe de volta sem convite
  await nega('bia', [`${dias}/${HOJE}`, { ev: [], h: [partida(2)] }]);
  await nega('bia', [`${p}/presencas/e1@${HOJE}`, { r: { 1: { s: 'vai', at: 1 } } }]);
  await nega('bia', [`convites/novo${g.convite}`, { gid: p.split('/')[1], nome: 'Vôlei' }]);
  await pode('org', [p, { ...antigo, admins: ['org'] }]); // a limpeza que o app faz sozinho
});

test('parar por hoje e melhor de 3: só quem organiza grava', async () => {
  const { g, p } = await grupo();
  const novo = comDados(g, { fora: [3], md: { volei: 3 } });
  await nega('bia', [p, novo]);
  await nega('anon-ze', [p, comDados(g, { fora: [3] })]); // nem quem marca o placar
  await nega('anon-ze', [p, comDados(g, { md: { volei: 3 } })]);
  await pode('org', [p, novo]);
  await pode('anon-ze', [p, comDados(novo, { st: { a: 1, b: 0 }, m: 3 })]); // o placar segue funcionando com os campos novos
});

/* usuarios/{uid}: grava só os campos dados (como o merge do app) e, com hora, põe a hora do servidor em termos.em */
async function usuario(uid, dono, d, { hora = true, campos = Object.keys(d) } = {}) {
  const w = { update: { name: `${BASE}/usuarios/${dono}`, fields: encF(d) }, updateMask: { fieldPaths: campos.map(k => k === 'termos' && d.termos && !Array.isArray(d.termos) && typeof d.termos === 'object' ? Object.keys(d.termos).map(x => 'termos.' + x) : k).flat() },
    ...('termos' in d && hora ? { updateTransforms: [{ fieldPath: 'termos.em', setToServerValue: 'REQUEST_TIME' }] } : {}) };
  const r = await fetch(`${URL_}:commit`, { method: 'POST', headers: { Authorization: `Bearer ${token(uid)}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: [w] }) });
  return r.ok ? 200 : r.status;
}
const V = '2026-12-28', novoUid = (t = 'u') => `${t}${process.pid}x${++n}`;

test('termos: cada um grava só o próprio aceite, com Google ou só com o nome', async () => {
  for (const eu of [novoUid('eu'), novoUid('anon')]) {
    assert.equal(await usuario('intruso', eu, { termos: { v: V } }), 403);
    assert.equal(await usuario('anon-ze', eu, { termos: { v: V } }), 403);
    assert.equal(await usuario(eu, eu, { termos: { v: V } }), 200, 'documento novo');
    assert.equal(await usuario('intruso', eu, { termos: { v: V } }), 403);
    assert.equal(await usuario(eu, eu, { termos: { v: '2027-01-01' } }), 200, 'versão nova');
    assert.equal(await le('intruso', `usuarios/${eu}`), 403);
    assert.equal(await le(eu, `usuarios/${eu}`), 200);
    await nega('intruso', [`usuarios/${eu}`, null]);
    await pode(eu, [`usuarios/${eu}`, null]); // excluir a conta apaga o aceite junto
    assert.equal(await le(eu, `usuarios/${eu}`), 404);
  }
});
test('termos: versão, data ou campo fora do formato é negado', async () => {
  const eu = novoUid(), cria = d => usuario(eu, eu, d);
  for (const existe of [false, true]) {
    if (existe) await pode('owner', [`usuarios/${eu}`, { grupos: ['g1'] }]);
    for (const v of [1, true, null, '', 'x', '2026-12-28x', GRANDE, { a: 1 }, [V]]) assert.equal(await cria({ termos: { v } }), 403, `v = ${String(v).slice(0, 20)}`);
    assert.equal(await cria({ termos: { v: V, lixo: 1 } }), 403);
    assert.equal(await cria({ termos: {} }), 403); // só a hora, sem versão
    assert.equal(await usuario(eu, eu, { termos: { v: V } }, { hora: false }), 403); // sem hora
    assert.equal(await usuario(eu, eu, { termos: { v: V, em: '2026-12-28' } }, { hora: false }), 403); // hora escolhida pela pessoa
    assert.equal(await usuario(eu, eu, { termos: V }, { hora: false }), 403);
    assert.equal(await cria({ lixo: 1 }), 403);
    assert.equal(await cria({ termos: { v: V }, lixo: 1 }), 403);
  }
  assert.equal(await cria({ termos: { v: V } }), 200);
  assert.equal(await usuario(eu, eu, {}, { campos: ['termos'] }), 403); // tirar o registro sem excluir a conta
});
test('usuarios: a versão antiga do app continua gravando, com ou sem aceite e com campo que ela já tinha', async () => {
  const eu = novoUid();
  assert.equal(await usuario(eu, eu, { grupos: ['g1'], atual: 'g1', nomes: { g1: 'Vôlei' } }), 200); // conta nova, sem aceite
  assert.equal(await usuario(eu, eu, { fcm: ['tok'] }), 200);
  await pode('owner', [`usuarios/${eu}`, { grupos: ['g1'], atual: 'g1', velho: 1 }]);
  assert.equal(await usuario(eu, eu, { termos: { v: V } }), 200);
  await new Promise(r => setTimeout(r, 20)); // outra hora: o aceite antigo não é conferido de novo
  assert.equal(await usuario(eu, eu, { atual: 'g2' }), 200);
  assert.equal(await usuario(eu, eu, { nomes: { g2: 'Racha' } }), 200);
  assert.equal(await usuario(eu, eu, {}, { campos: ['atual'] }), 200); // sair do grupo apaga o campo
});

/* Ataques da verificação de segurança de 28/12/2026: todos passavam antes */
const entraNo = (g, uid, x) => ({ ...g, membros: [...g.membros, uid], perfis: { ...g.perfis, [uid]: { nome: 'Eu', foto: '', pid: null, ...x } }, ultimoConvite: g.convite });
test('ataque: entrar e sair não apaga os nomes sem conta um por um', async () => {
  const { g, p } = await grupo();
  const v = entraNo(g, 'anon-x', { visitante: true, jogo: 'e1' });
  await pode('anon-x', [p, v]);
  await nega('anon-x', [p, comPerfil(v, 'anon-x', { pid: 4 })]); // visitante não assume nome da lista
  const m = comPerfil(entraNo(g, 'mau'), 'mau', { pid: 4 });
  await pode('owner', [p, m]);
  const fora = semEu(m, 'mau', { ...semJogador(m, 3), excluidos: ['mau'] });
  await nega('mau', [p, semEu(m, 'mau', semJogador(m, 3))]);
  await nega('mau', [p, { ...fora, excluidos: ['bia'] }]);
  await pode('mau', [p, fora]);
  await nega('mau', [p, entraNo(fora, 'mau')]); // com a mesma conta não volta
  await nega('mau', [p, { ...entraNo(fora, 'mau'), excluidos: [] }]);
  await nega('bia', [p, { ...fora, excluidos: [] }]);
  await pode('outra', [p, entraNo(fora, 'outra')]);
});
test('ataque: jogo com id repetido não apaga as presenças do jogo de outra pessoa', async () => {
  const { g, p } = await grupo(), k = `${p}/presencas/e1@${HOJE}`, meu = jogo('eabc_bia', 'bia'), com = j => comDados(g, { evs: [...g.dados.evs, j] });
  await pode('owner', [k, { r: { 1: { s: 'vai', at: 1 } } }], [`${p}/presencas/eabc_bia@${HOJE}`, { r: { 1: { s: 'vai', at: 1 } } }]);
  for (const id of ['e1', 'eabc', 'eabc_novo', 'eabc_bia_novo', 'x_bia']) await nega('bia', [p, com(jogo(id, 'bia'))]);
  await pode('bia', [p, com(meu)]);
  await nega('bia', [p, { ...com({ ...meu, id: 'e1' }), jogoPos: 2 }]);
  await nega('bia', [p, { ...com(meu), jogoPos: 2 }], [k, null]);
  await pode('bia', [p, { ...g, jogoPos: 2 }], [`${p}/presencas/eabc_bia@${HOJE}`, null]); // excluir o próprio segue normal
  await pode('owner', [p, g]);
  const uid = 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4', G = { ...g, membros: [...g.membros, uid], perfis: { ...g.perfis, [uid]: { nome: 'U', foto: '', pid: null } } };
  await pode('owner', [p, G]);
  await pode(uid, [p, comDados(G, { evs: [...g.dados.evs, jogo(`e${Date.now().toString(36)}_${uid}`, uid)] })]); // id do tamanho de verdade
});
test('ataque: jogo com número ou data absurda', async () => {
  const { g, p } = await grupo(), com = x => comDados(g, { evs: [...g.dados.evs, { ...jogo('eabc_bia', 'bia'), ...x }] });
  for (const x of [{ rep: false, date: '' }, { rep: false, date: 'abc' }, { dow: 99 }, { dow: -1 }, { t: '99:99' }, { prazo: 1e15 }, { val: -50 }, { mval: 1e12 }, { vagas: -1 }, { min: -1 }])
    await nega('bia', [p, com(x)]);
  await pode('bia', [p, com({ rep: true, date: '', vagas: 99, min: 60, prazo: 24, pay: 'mensal', val: 12.5, mval: 60, pix: 'a@b.c', pixn: 'Bia', pixc: 'Fortaleza' })]);
});
test('ataque: furar a fila de vagas e apagar a própria falta', async () => {
  const { g, p } = await grupo(), k = `${p}/presencas/e1@${HOJE}`, agora = Date.now(), o = { 1: { s: 'vai', at: agora - 9e6 } };
  await nega('bia', [k, { r: { 2: { s: 'vai', at: 1 } } }]);
  await nega('bia', [k, { r: { 2: { s: 'vai' } } }]);
  await nega('bia', [k, { r: { 2: { s: 'vai', at: agora - 3600e3 } } }]);
  await pode('bia', [k, { r: { 2: { s: 'vai', at: agora } } }]);
  const velho = { s: 'vai', at: agora - 8e6 };
  await pode('owner', [k, { r: { ...o, 2: velho } }]);
  await nega('bia', [k, { r: { ...o, 2: { ...velho, at: velho.at - 1 } } }]);
  await pode('bia', [k, { r: { ...o, 2: { ...velho, pg: 1 } } }]); // "Já paguei" não perde o lugar na fila
  await pode('bia', [k, { r: { ...o, 2: { s: 'nao', at: agora, late: true } } }]);
  await nega('bia', [k, { r: { ...o, 2: { s: 'vai', at: agora } } }]); // tirar a desistência
  await pode('bia', [k, { r: { ...o, 2: { s: 'vai', at: agora, late: true } } }]);
  const falta = { ...velho, nf: 1 };
  await pode('owner', [k, { r: { ...o, 2: falta } }]);
  await nega('bia', [k, { r: { ...o, 2: velho } }]);
  await nega('bia', [k, { r: o }]);
  const sai = semEu(g, 'bia', { ...semJogador(g, 1), excluidos: ['bia'] });
  await nega('bia', [p, semEu(g, 'bia')], [k, { r: o }]); // sair podendo voltar
  await pode('org', [k, { r: { ...o, 2: velho } }]); // quem organiza tira
  // excluir a conta: apaga também as faltas, muitas de uma vez
  const ks = Array.from({ length: 60 }, (_, i) => `${p}/presencas/e1@${dia(-7 * i)}`);
  await pode('owner', ...ks.map(x => [x, { r: { ...o, 2: falta } }]));
  await pode('bia', [p, sai], ...ks.map(x => [x, { r: o }]));
});
test('ataque: presença de jogo inventado ou de data impossível', async () => {
  const { p } = await grupo(), r = { 2: { s: 'nao', at: 1 } };
  for (const o of ['lixo', 'e1@2020-01-01', `e1@${dia(900)}`, 'e1@2026-99-99', `${'x'.repeat(300)}@${HOJE}`]) await nega('bia', [`${p}/presencas/${o}`, { r }]);
  await nega('novo', [`${p}/presencas/e1@${HOJE}`, { r: {} }]);
  await pode('bia', [`${p}/presencas/e1@${dia(300)}`, { r }]);
});
test('ataque: quem marca o placar não inventa pontos nem repete partida', async () => {
  const { dias } = await grupo(), d = `${dias}/${HOJE}`, P1 = partida(1), L1 = lance(1);
  for (const x of [{ v: 1e9 }, { v: -1 }, { k: 'v' }, { k: 'n' }, { sc: 5 }]) await nega('anon-ze', [d, { ev: [lance(1, x)], h: [] }]);
  for (const x of [{ sa: -1 }, { sb: 1e9 }]) await nega('anon-ze', [d, { ev: [], h: [partida(1, x)] }]);
  await pode('owner', [d, { ev: [L1], h: [P1] }]);
  await nega('anon-ze', [d, { ev: [L1], h: [P1, P1] }]);
  await nega('anon-ze', [d, { ev: [L1, L1], h: [P1] }]);
  await pode('anon-ze', [d, { ev: [L1, lance(2, { sp: 'basquete', k: 'pts', v: 3 })], h: [P1] }]);
});
test('ataque: tetos de quantidade', async () => {
  const { g, p, dias } = await grupo(), mk = (q, f) => Array.from({ length: q }, (_, i) => f(i));
  const J = comDados(g, { evs: mk(200, i => jogo('z' + i)) }), novo = jogo('eabc_bia', 'bia');
  await pode('owner', [p, J]);
  await nega('bia', [p, comDados(J, { evs: [...J.dados.evs, novo] })]);
  await pode('org', [p, comDados(J, { evs: [...J.dados.evs, novo] })]);
  const M = { ...g, membros: [...g.membros, ...mk(296, i => 'm' + i)] };
  await pode('owner', [p, M]);
  await nega('eu', [p, entraNo(M, 'eu')]);
  const d = `${dias}/${HOJE}`, h = mk(200, i => partida(i + 1));
  await pode('owner', [p, g], [d, { ev: [], h }]);
  await nega('anon-ze', [d, { ev: [], h: [partida(999), ...h] }]);
});
test('ataque: convite só leva o id e o nome do grupo', async () => {
  const { gid, g } = await grupo(), c = `convites/${g.convite}`;
  await nega('org', [c, { gid, nome: GRANDE }]);
  await nega('org', [c, { gid, nome: 'Vôlei', lixo: 1 }]);
  await pode('org', [c, { gid, nome: 'x'.repeat(40) }]);
});
