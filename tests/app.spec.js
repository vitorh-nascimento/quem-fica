// Fluxos do modo sem conta (dados no localStorage) e screenshots das telas principais.
const { test, expect } = require('@playwright/test');

const QUINTA = new Date('2026-12-10T10:00:00'); // data fixa: o jogo semanal padrão (quinta) cai "hoje"

test.beforeEach(async ({ page }) => {
  // sem Firebase: o app roda só com os dados do aparelho e nunca fala com a conta real
  await page.route('**/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.QF_FIREBASE=null' }));
  await page.route('https://www.gstatic.com/**', r => r.abort());
  await page.clock.setFixedTime(QUINTA);
  await page.goto('/');
});

const act = (page, a) => page.locator(`[data-act="${a}"]`).first();
const sheet = page => page.locator('#sheet');
const state = page => page.evaluate(() => JSON.parse(localStorage.getItem('quemfica.v1')));
const nomes = (s, ids) => ids.map(id => s.players.find(p => p.id === id).n).sort();

/* "Carregar exemplo": Ana, Bruno, Carla, Diego, Elisa, Felipe confirmados no "Vôlei na areia" de hoje, times de 3 */
async function exemplo(page) {
  await act(page, 'tab:galera').click();
  await act(page, 'grpseg:ajustes').click();
  await act(page, 'demo').click();
  await act(page, 'demook').click();
  await act(page, 'tab:agenda').click();
}
/* abre o jogo do exemplo e começa com quem chegou (tirando os nomes em `faltou`) */
async function chamada(page, faltou = []) {
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  await act(page, 'step:presenca').click();
  await page.getByRole('button', { name: 'Fazer a chamada e começar o jogo' }).click();
  for (const n of faltou) await sheet(page).getByRole('button', { name: new RegExp(n) }).click();
  await sheet(page).getByRole('button', { name: /^Começar com/ }).click();
}
const aviso = page => page.locator('#view .note').first();
const presentes = page => page.locator('.who').first().locator('li .check.on');

test('agenda: criar jogo semanal, presença, cancelar só a semana, desfazer, excluir', async ({ page }) => {
  await exemplo(page);
  await page.getByRole('button', { name: '+ Novo jogo' }).click();
  await page.locator('#ef-n').fill('Vôlei de quinta');
  await page.getByRole('button', { name: 'Criar jogo' }).click();
  await expect(page.locator('.ecard')).toContainText('Toda quinta · próximo hoje');

  await page.getByRole('button', { name: 'Marcar presença' }).click();
  await sheet(page).getByRole('button', { name: /Ana/ }).click();
  await expect(sheet(page).getByRole('button', { name: /Ana/ })).toContainText('Vai');
  await sheet(page).getByRole('button', { name: 'Pronto' }).click();
  await expect(page.locator('.ecard')).toContainText('1 confirmados');

  await page.getByRole('button', { name: 'Cancelar jogo' }).click();
  await sheet(page).getByRole('button', { name: 'Cancelar só o de 10/12' }).click();
  await expect(sheet(page)).toContainText('Semana que vem tem de novo');
  await sheet(page).getByRole('button', { name: 'Fechar' }).click();
  await expect(page.locator('.ecard .tag')).toHaveText('Cancelado');
  await expect(page.locator('.cxmsg')).toContainText('nesta semana');
  expect((await state(page)).evs.find(e => e.n === 'Vôlei de quinta').cx).toEqual(['2026-12-10']);

  await page.getByRole('button', { name: 'Desfazer cancelamento' }).click();
  await expect(page.getByRole('button', { name: 'Cancelar jogo' })).toBeVisible();
  await expect(page.locator('.ecard .tag')).toHaveText('Vôlei');

  await page.getByText('Agenda, regras e mais').click();
  await page.getByRole('button', { name: 'Excluir este jogo' }).click();
  await sheet(page).getByRole('button', { name: 'Excluir' }).click();
  await expect(page.getByRole('heading', { name: /Próximos jogos/ })).toBeVisible();
  await expect(page.getByText('Vôlei de quinta')).toHaveCount(0);
});

test('agenda: editar jogo mantém confirmações; mudar o dia zera', async ({ page }) => {
  await exemplo(page);
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  await expect(page.locator('.ecard')).toContainText('6 de 12 confirmados');
  await page.getByRole('button', { name: 'Editar jogo' }).click();
  await expect(page.locator('#ef-n')).toHaveValue('Vôlei na areia');
  await page.locator('#view').evaluate(v => v.scrollTop = 0);
  await expect(page).toHaveScreenshot('editar-jogo.png');
  await page.locator('#ef-n').fill('Vôlei da tarde');
  await page.locator('#ef-loc').fill('Praia do meio');
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(page.locator('.ecard')).toContainText('Vôlei da tarde');
  await expect(page.locator('.ecard')).toContainText('Praia do meio');
  await expect(page.locator('.ecard')).toContainText('6 de 12 confirmados');
  const id = (await state(page)).evs[0].id;

  await page.getByRole('button', { name: 'Editar jogo' }).click();
  await page.locator('#ef-date').fill('11122026');
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(page.locator('.ecard')).toContainText('Amanhã');
  await expect(page.locator('.ecard')).toContainText('0 de 12 confirmados');
  const s = await state(page);
  expect(s.evs[0].id).toBe(id);
  expect(Object.keys(s.pres).filter(k => k.startsWith(id + '@'))).toEqual([]);
});

test('agenda: jogo avulso cancelado fica "Cancelado" na lista', async ({ page }) => {
  await exemplo(page);
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  await page.getByRole('button', { name: 'Cancelar jogo' }).click();
  await sheet(page).getByRole('button', { name: 'Cancelar o jogo' }).click();
  await sheet(page).getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: '← Jogos' }).click();
  await expect(page.locator('.ecard.cx')).toContainText('Cancelado');
  await expect(page.locator('.ecard.cx')).not.toContainText('Marcar presença');
});

test('chamada fica dentro do jogo; tirar, pôr e pessoa nova', async ({ page }) => {
  await exemplo(page);
  await chamada(page, ['Ana']);
  await expect(act(page, 'step:chamada')).toHaveClass(/on/);
  await expect(aviso(page)).toContainText('Falta anotada: Ana');
  await expect(page.getByRole('heading', { name: /Quem está no jogo/ })).toContainText('5');

  await page.getByRole('button', { name: 'Marcar ausente: Bruno' }).click();
  await expect(presentes(page)).toHaveCount(4);
  await page.locator('summary', { hasText: 'Chegou mais alguém?' }).click();
  await page.getByRole('button', { name: 'Marcar presente: Ana' }).click();
  await expect(presentes(page)).toHaveCount(5);

  await page.getByRole('button', { name: '+ Pessoa nova' }).click();
  await page.locator('#pf-n').fill('Zeca');
  await sheet(page).getByRole('button', { name: 'Adicionar' }).click();
  await expect(aviso(page)).toContainText('Zeca entrou no jogo de hoje');
  await expect(presentes(page)).toHaveCount(6);
});

test('faltas: chamada repetida não conta em dobro, tirar uma, excluir jogo mantém', async ({ page }) => {
  await exemplo(page);
  const furos = async n => page.evaluate(n => { const S = JSON.parse(localStorage.getItem('quemfica.v1')); const p = S.players.find(p => p.n === n);
    let f = p.furos || 0; for (const k in S.pres) { const v = S.pres[k][p.id]; if (v && (v.late || v.nf)) f++ } return f }, n);
  await chamada(page, ['Ana']);
  expect(await furos('Ana')).toBe(1);
  // refaz a chamada: a Ana já vem marcada como falta e não conta de novo
  await act(page, 'tab:agenda').click();
  await chamada(page, []);
  expect(await furos('Ana')).toBe(1);
  // agora ela chegou: a falta sai
  await act(page, 'tab:agenda').click();
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  await act(page, 'step:presenca').click();
  await page.getByRole('button', { name: 'Fazer a chamada e começar o jogo' }).click();
  await sheet(page).getByRole('button', { name: /Ana/ }).click();
  await sheet(page).getByRole('button', { name: /^Começar com 6/ }).click();
  expect(await furos('Ana')).toBe(0);
  // falta de novo, organizador tira pelo cadastro
  await act(page, 'tab:agenda').click();
  await chamada(page, ['Bruno', 'Carla']);
  await act(page, 'tab:galera').click();
  await page.locator('.roster').getByRole('button', { name: /Bruno/ }).click();
  await expect(sheet(page)).toContainText('1 falta');
  await sheet(page).getByRole('button', { name: 'Tirar uma' }).click();
  await expect(sheet(page)).not.toContainText('1 falta');
  expect(await furos('Bruno')).toBe(0);
  await act(page, 'close').click();
  // excluir o jogo não apaga a falta da Carla
  await act(page, 'tab:agenda').click();
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  await act(page, 'step:presenca').click();
  await page.locator('details.more summary').click();
  await page.getByRole('button', { name: 'Excluir este jogo' }).click();
  await sheet(page).getByRole('button', { name: 'Excluir', exact: true }).click();
  expect(await furos('Carla')).toBe(1);
});

test('sorteio aleatório, sem nível', async ({ page }) => {
  await exemplo(page);
  await chamada(page);
  await act(page, 'step:times').click();
  const vistos = new Set();
  for (let i = 0; i < 8; i++) {
    await page.getByRole('button', { name: 'Sortear times' }).click();
    await expect(sheet(page)).toContainText('Todo mundo joga: 3 contra 3');
    await page.keyboard.press('Escape');
    const s = await state(page);
    expect(s.A).toHaveLength(3); expect(s.B).toHaveLength(3);
    vistos.add(nomes(s, s.A).join());
  }
  expect(vistos.size).toBeGreaterThan(1); // times mudam de um sorteio pro outro
  await act(page, 'step:chamada').click();
  await act(page, 'editp:1').click();
  await expect(sheet(page)).toContainText('O sorteio é aleatório');
  await expect(sheet(page)).not.toContainText(/nível/i);
});

test('sorteio: fixos caem um em cada time', async ({ page }) => {
  await exemplo(page);
  for (const n of ['Ana', 'Bruno']) {
    await act(page, 'tab:galera').click();
    await page.locator('.roster').getByRole('button', { name: new RegExp(n) }).click();
    await page.locator('#pf-fx-volei').check();
    await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  }
  await act(page, 'tab:agenda').click();
  await chamada(page);
  await act(page, 'step:times').click();
  for (let i = 0; i < 6; i++) {
    await page.getByRole('button', { name: 'Sortear times' }).click();
    await expect(sheet(page)).toContainText('Fixos separados');
    await page.keyboard.press('Escape');
    const s = await state(page), a = nomes(s, s.A);
    expect(a.includes('Ana')).not.toBe(a.includes('Bruno'));
  }
});

test('sorteio com número ímpar: 3 presentes em 1x1', async ({ page }) => {
  await exemplo(page);
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  await act(page, 'step:regras').click();
  await act(page, 'per:-1').click();
  await act(page, 'per:-1').click();
  await act(page, 'tab:agenda').click();
  await chamada(page, ['Diego', 'Elisa', 'Felipe']);
  await act(page, 'step:times').click();
  await page.getByRole('button', { name: 'Sortear times' }).click();
  await expect(sheet(page)).toContainText('São 3 presentes pra 2 vagas');
  await sheet(page).getByRole('button', { name: 'Todo mundo joga: 2 contra 1' }).click();
  await expect(sheet(page)).toContainText('Todo mundo joga: 2 contra 1.');
  const s = await state(page);
  expect(s.A.length + s.B.length).toBe(3);
  expect(s.Q).toHaveLength(0);
});

test('sorteio com menos de 2 presentes avisa', async ({ page }) => {
  await exemplo(page);
  await chamada(page, ['Bruno', 'Carla', 'Diego', 'Elisa', 'Felipe']);
  await act(page, 'step:times').click();
  await page.getByRole('button', { name: 'Sortear times' }).click();
  await expect(aviso(page)).toContainText('Marque quem está no jogo antes de sortear');
});

test('placar, rodízio e corrigir/apagar partida', async ({ page }) => {
  await exemplo(page);
  await chamada(page);
  await page.locator('summary', { hasText: 'Chegou mais alguém?' }).click();
  await page.getByRole('button', { name: '+ Pessoa nova' }).click();
  await page.locator('#pf-n').fill('Zeca');
  await sheet(page).getByRole('button', { name: 'Adicionar' }).click();
  await act(page, 'step:times').click();
  await page.getByRole('button', { name: 'Sortear times' }).click();
  await sheet(page).getByRole('button', { name: 'Só os 6 que chegaram primeiro' }).click();
  await sheet(page).getByRole('button', { name: 'Bora jogar' }).click();

  await act(page, 'add:a:1').click();
  await expect(sheet(page)).toContainText('Quem fez?');
  const autor = (await sheet(page).locator('[data-act^="who:"]').first().textContent()).trim();
  await sheet(page).locator('[data-act^="who:"]').first().click();
  await expect(page.locator('.side.a .big')).toHaveText('1');
  await expect(page.locator('.feed')).toContainText(autor);

  await page.getByRole('button', { name: 'Terminar partida' }).click();
  await expect(act(page, 'fw:a')).toContainText('✓'); // 1 × 0 já vem marcado
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(sheet(page)).toContainText('Laranja venceu 1 × 0');
  await expect(sheet(page)).toContainText('Zeca'); // entra no lugar de quem perdeu
  await sheet(page).getByRole('button', { name: 'Confirmar rodízio' }).click();
  await expect(aviso(page)).toContainText('Laranja fica (1ª seguida). Entram: Zeca. Continuam do Azul');
  await expect(page.locator('.meta')).toContainText('Partida 2 de hoje');
  const s = await state(page);
  expect(s.B).toContain(s.players.find(p => p.n === 'Zeca').id);
  expect(s.Q).toHaveLength(1); // só 1 esperava: 2 do Azul continuam (sorteio) e 1 vai pra fila

  // corrigir em Times › Partidas de hoje
  await act(page, 'step:times').click();
  const hist = page.locator('.hist li').first();
  await expect(hist).toContainText('1 × 0');
  await hist.click();
  await sheet(page).getByRole('button', { name: /^Azul/ }).click();
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(hist).toContainText('0 × 1');
  await expect(hist).toContainText('venceu Azul');

  await hist.click();
  await act(page, 'hst:b:1').click();
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(hist).toContainText('0 × 2');

  await hist.click();
  await sheet(page).getByRole('button', { name: 'Apagar esta partida' }).click();
  await sheet(page).getByRole('button', { name: 'Apagar' }).click();
  await expect(aviso(page)).toContainText('Partida apagada.');
  await expect(page.locator('.hist')).toHaveCount(0);
});

test('Grupo: pessoas, posição e fixo por esporte', async ({ page }) => {
  await exemplo(page);
  await act(page, 'tab:galera').click();
  await expect(page.getByRole('heading', { name: /Galera deste aparelho/ })).toBeVisible();
  await expect(page.locator('.roster li')).toHaveCount(6);

  const ana = page.locator('.roster').getByRole('button', { name: /Ana/ });
  await ana.click();
  await expect(sheet(page).locator('.espseg button')).toHaveText(['Vôlei', 'Futebol', 'Basquete', 'Futevôlei']);
  await page.locator('#pf-p-volei').fill('Levantadora');
  await page.locator('#pf-fx-volei').check();
  await sheet(page).getByRole('button', { name: 'Futebol' }).click();
  await expect(page.locator('#pf-p-volei')).toBeHidden();
  await page.locator('#pf-p-futebol').fill('Goleira');
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(ana).toContainText('Levantadora · fixo'); // esporte principal do grupo

  await act(page, 'grpseg:ajustes').click();
  await expect(page.getByRole('button', { name: 'Salvar backup' })).toBeVisible();
});

test('cor por esporte: o jogo aberto manda na cor', async ({ page }) => {
  await exemplo(page);
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  const body = page.locator('body');
  const cor = () => page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--sp'));
  await expect(body).toHaveAttribute('data-sp', 'volei');
  const volei = await cor();
  await page.getByRole('button', { name: 'Editar jogo' }).click();
  await page.locator('#ef-sp').selectOption('futebol');
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(body).toHaveAttribute('data-sp', 'futebol');
  expect(await cor()).not.toBe(volei);
});

/* Screenshots no celular, claro e escuro. Atualizar depois de mudar o visual: npm test -- --update-snapshots */
for (const tema of ['light', 'dark']) {
  test(`telas no celular (${tema})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await page.addInitScript(() => { let s = 1; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; });
    await page.reload();
    await exemplo(page);
    const tela = async nome => { await page.locator('#view').evaluate(v => v.scrollTop = 0); await expect(page).toHaveScreenshot(`${nome}-${tema}.png`); };
    await tela('agenda');
    await chamada(page, ['Felipe']);
    await tela('chamada');
    await act(page, 'step:times').click();
    await page.getByRole('button', { name: 'Sortear times' }).click();
    await page.keyboard.press('Escape');
    await tela('times');
    await page.locator('#view').evaluate(v => v.scrollTop = v.scrollHeight);
    await expect(page).toHaveScreenshot(`times-fim-${tema}.png`);
    await act(page, 'step:placar').click();
    await act(page, 'add:a:1').click();
    await page.keyboard.press('Escape');
    await tela('placar');
    await act(page, 'tab:galera').click();
    await tela('grupo');
  });
}

test('Pix: CRC16 e copia e cola batem com exemplos conhecidos', async ({ page }) => {
  // CRC-16/CCITT-FALSE: valor de conferência padrão de "123456789" é 29B1
  expect(await page.evaluate(() => crc16('123456789'))).toBe('29B1');
  // exemplo do manual do BR Code do Banco Central (chave aleatória de exemplo, sem valor)
  expect(await page.evaluate(() => pixCode('123e4567-e12b-12d1-a456-426655440000', 'Fulano de Tal', 'BRASILIA', 0)))
    .toBe('00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440000520400005303986' + '5802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D');
  expect(await page.evaluate(() => ['123.456.789-09', '12.345.678/0001-90', '+55 (85) 99999-0000', 'Fulano@Email.com', '85999990000', 'abc'].map(pixKey)))
    .toEqual(['12345678909', '12345678000190', '+5585999990000', 'fulano@email.com', '85999990000', null]);
});

test('Pix: a chave aparece escondida em parte, em cada formato', async ({ page }) => {
  expect(await page.evaluate(() => ['12345678909', '12345678000190', '+5585999990000', '+558533330000', 'fulano@email.com', 'ab@x.co', '123e4567-e12b-12d1-a456-426655440000', 'qualquer coisa', undefined].map(pixMask)))
    .toEqual(['***.***.789-**', '**.***.678/0001-**', '+55 (85) *****-0000', '+55 (85) *****-0000', 'f***@email.com', '***@x.co', 'aleatória, final 0000', '***', '***']);
});

test('Pix: chave no formulário do jogo com custo, validada', async ({ page }) => {
  await exemplo(page);
  await page.getByRole('button', { name: '+ Novo jogo' }).click();
  await expect(page.locator('#ef-pix')).toBeHidden(); // sem custo: sem Pix
  await page.locator('#ef-n').fill('Futevôlei pago');
  await page.locator('#ef-pay').selectOption('per');
  await page.locator('#ef-val').fill('12,50');
  await page.locator('#ef-pix').fill('chave errada');
  await page.getByRole('button', { name: 'Criar jogo' }).click();
  expect(await page.locator('#ef-pix').evaluate(i => i.validationMessage)).toContain('Chave Pix inválida');
  await page.locator('#ef-pix').fill('123E4567-E12B-12D1-A456-426655440000');
  await page.locator('#ef-pixn').fill('Ana Lima');
  await page.locator('#ef-pixc').fill('Fortaleza');
  await expect(sheet(page)).toHaveScreenshot('pix-form.png');
  await page.getByRole('button', { name: 'Criar jogo' }).click();
  const e = (await state(page)).evs.find(e => e.n === 'Futevôlei pago');
  expect(e).toMatchObject({ pay: 'per', val: 12.5, pix: '123e4567-e12b-12d1-a456-426655440000', pixn: 'Ana Lima', pixc: 'Fortaleza' });
});

test('chamada: quem chega atrasado perde a falta; convidado entra nos presentes', async ({ page }) => {
  await exemplo(page);
  await chamada(page, ['Ana']);
  const ana = () => state(page).then(s => Object.values(s.pres)[0][1]);
  expect((await ana()).nf).toBe(1);
  await page.locator('summary', { hasText: 'Chegou mais alguém?' }).click();
  await page.getByRole('button', { name: 'Marcar presente: Ana' }).click();
  expect((await ana()).nf).toBeUndefined();

  await page.getByRole('button', { name: '+ Convidado (não é do grupo)' }).click();
  await page.locator('#gst-n').fill('Primo');
  await sheet(page).getByRole('button', { name: 'Adicionar' }).click();
  await expect(aviso(page)).toContainText('Primo entrou no jogo como convidado');
  await expect(page.locator('.who li', { hasText: 'Primo' })).toContainText('convidado');
  await expect(presentes(page)).toHaveCount(7);
});

test('ranking: vitória 3, dia 1, falta -2; do jogo e do grupo', async ({ page }) => {
  await exemplo(page);
  await chamada(page, ['Felipe']);
  await act(page, 'step:times').click();
  await page.getByRole('button', { name: 'Sortear times' }).click();
  await sheet(page).getByRole('button', { name: /Todo mundo joga/ }).or(sheet(page).getByRole('button', { name: 'Bora jogar' })).first().click();
  await act(page, 'step:placar').click();
  await page.getByRole('button', { name: 'Terminar partida' }).click();
  await expect(sheet(page).getByRole('button', { name: 'Salvar' })).toBeDisabled(); // 0 × 0 sem vencedor
  await act(page, 'fw:a').click();
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  await act(page, 'finok').click();

  const linha = n => page.locator('table').first().locator('tr', { hasText: n }).locator('td');
  const conferir = async () => {
    const s = await state(page), h = s.h[0];
    const id = n => s.players.find(p => p.n === n).id;
    await expect(linha('Felipe').nth(1)).toHaveText('-2');
    for (const n of ['Ana', 'Bruno']) await expect(linha(n).nth(1)).toHaveText(h[h.w].includes(id(n)) ? '4' : '1');
  };
  await act(page, 'step:ranking').click();
  await conferir();
  await act(page, 'tab:galera').click();
  await act(page, 'grpseg:ranking').click();
  await conferir();
});

test('terminar partida: placar digitado escolhe o vencedor', async ({ page }) => {
  await exemplo(page);
  await chamada(page);
  await act(page, 'step:times').click();
  await page.getByRole('button', { name: 'Sortear times' }).click();
  await page.keyboard.press('Escape');
  await act(page, 'step:placar').click();
  await page.getByRole('button', { name: 'Terminar partida' }).click();
  await page.locator('#sc-a').fill('8');
  await page.locator('#sc-b').fill('8');
  await expect(sheet(page).getByRole('button', { name: 'Empate não vale' })).toBeDisabled();
  await page.locator('#sc-b').fill('12');
  await expect(act(page, 'fw:b')).toContainText('✓');
  await expect(sheet(page)).toHaveScreenshot('terminar-partida.png');
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  await act(page, 'finok').click();
  const h = (await state(page)).h[0];
  expect([h.w, h.sa, h.sb, h.u]).toEqual(['b', 8, 12, undefined]);
});

test('só finalizar: a partida conta e os times continuam', async ({ page }) => {
  await exemplo(page);
  await chamada(page);
  await act(page, 'step:times').click();
  await act(page, 'draw').click();
  await sheet(page).getByRole('button', { name: 'Bora jogar' }).click();
  const antes = await state(page);
  await act(page, 'finq').click();
  await act(page, 'fw:a').click();
  await act(page, 'fok').click();
  await sheet(page).getByRole('button', { name: /^Só finalizar/ }).click();
  const s = await state(page);
  expect(s.h).toHaveLength(1);
  expect(s.h[0].w).toBe('a');
  expect([s.A, s.B, s.Q]).toEqual([antes.A, antes.B, antes.Q]);
});

test('montar times na mão e ver as partidas do grupo e da pessoa', async ({ page }) => {
  await exemplo(page);
  await chamada(page);
  await act(page, 'step:times').click();
  await page.getByRole('button', { name: 'Montar na mão' }).click();
  for (const b of ['Ana: Laranja', 'Bruno: Laranja', 'Carla: Azul']) await sheet(page).getByRole('button', { name: b }).click();
  await page.screenshot({ path: 'test-results/montar.png', animations: 'disabled' });
  await sheet(page).getByRole('button', { name: 'Usar esses times' }).click();
  let s = await state(page);
  expect(nomes(s, s.A)).toEqual(['Ana', 'Bruno']);
  expect(nomes(s, s.B)).toEqual(['Carla']);
  expect(s.Q).toHaveLength(3);
  await act(page, 'step:placar').click();
  await act(page, 'finq').click();
  await act(page, 'fw:b').click();
  await act(page, 'fok').click();
  await sheet(page).getByRole('button', { name: 'Salvar e manter os mesmos times' }).click();
  await act(page, 'tab:galera').click();
  await act(page, 'grpseg:partidas').click();
  await expect(page.locator('.partidas li')).toContainText('venceu Azul');
  await page.screenshot({ path: 'test-results/partidas.png' });
  await page.locator('#histp').selectOption({ label: 'Ana' });
  await expect(page.locator('.partidas li')).toContainText('Perdeu');
  await page.locator('#histp').selectOption({ label: 'Carla' });
  await expect(page.locator('.partidas li')).toContainText('Venceu');
});

test('faltas: jogo cancelado não conta, nem depois de cancelar outra semana', async ({ page }) => {
  await exemplo(page);
  await page.evaluate(() => { const S = JSON.parse(localStorage.getItem('quemfica.v1'));
    const e = S.evs.find(e => e.n === 'Vôlei na areia'), ana = S.players.find(p => p.n === 'Ana');
    e.rep = true; e.dow = 4; S.pres[e.id + '@2026-12-10'][ana.id] = { s: 'nao', at: 1, late: true };
    localStorage.setItem('quemfica.v1', JSON.stringify(S));
    Storage.prototype.setItem = () => {}; }); // o app salva ao sair e apagaria a marca injetada
  await page.reload();
  const faltaDaAna = async () => {
    await act(page, 'tab:galera').click();
    await act(page, 'grpseg:pessoas').click();
    await page.locator('.roster').getByRole('button', { name: /Ana/ }).click();
    return sheet(page);
  };
  const cancelar = async dia => {
    await act(page, 'tab:agenda').click();
    await page.getByRole('button', { name: /Vôlei na areia/ }).click();
    await act(page, 'step:presenca').click();
    await page.getByRole('button', { name: 'Cancelar jogo' }).click();
    await sheet(page).getByRole('button', { name: `Cancelar só o de ${dia}` }).click();
    await sheet(page).getByRole('button', { name: 'Fechar' }).click();
  };
  await expect(await faltaDaAna()).toContainText('1 falta');
  await act(page, 'close').click();
  await cancelar('10/12');
  await expect(await faltaDaAna()).not.toContainText('falta');
  await page.clock.setFixedTime(new Date('2026-12-17T10:00:00'));
  await page.reload();
  await cancelar('17/12');
  await expect(await faltaDaAna()).not.toContainText('falta');
});


test('trocar de lado: muda só o desenho e continua depois de reabrir', async ({ page }) => {
  await exemplo(page);
  await chamada(page);
  await act(page, 'step:placar').click();
  const x = async c => (await page.locator(`.board .side.${c}`).boundingBox()).x;
  expect(await x('a')).toBeLessThan(await x('b'));
  const antes = await state(page);
  await page.getByRole('button', { name: 'Trocar de lado' }).click();
  expect(await x('a')).toBeGreaterThan(await x('b'));
  const q = async c => (await page.locator(`.court .${c}`).boundingBox()).x; // nomes em quadra trocam junto
  expect(await q('a')).toBeGreaterThan(await q('b'));
  const depois = await state(page);
  expect([depois.A, depois.B]).toEqual([antes.A, antes.B]);
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/inv/);
});

test('cara ou coroa: a moeda escolhe um dos times', async ({ page }) => {
  await exemplo(page);
  await chamada(page);
  await act(page, 'step:placar').click();
  await page.getByRole('button', { name: 'Cara ou coroa' }).click();
  await sheet(page).getByRole('button', { name: 'Jogar a moeda' }).click();
  await expect(sheet(page).getByRole('status')).toHaveText(/Deu (cara! Laranja|coroa! Azul) escolhe\./);
});

test('Histórico: partida repetida é avisada, horário editável e dá pra apagar', async ({ page }) => {
  await exemplo(page);
  // duplica uma partida no armazenamento, como aconteceu no jogo de sábado (antes de o app abrir)
  await page.addInitScript(() => {
    if (sessionStorage.dup) return; sessionStorage.dup = '1';
    const s = JSON.parse(localStorage.getItem('quemfica.v1'));
    const h = { m: 7, sp: 'volei', a: [1, 2, 3], b: [4, 5, 6], sa: 25, sb: 19, w: 'a', d: '2026-12-10', t: '21:30' };
    s.h = [h, { ...h, a: [...h.a], b: [...h.b] }];
    localStorage.setItem('quemfica.v1', JSON.stringify(s));
  });
  await page.reload();
  await act(page, 'tab:galera').click();
  await act(page, 'grpseg:partidas').click();
  const itens = page.locator('.partidas li');
  await expect(itens).toHaveCount(2);
  await expect(itens.first()).toContainText('21:30');
  await expect(itens.first()).toContainText('Parece repetida');

  await itens.first().getByRole('button', { name: 'Editar ou apagar' }).click();
  await sheet(page).locator('#hs-t').fill('22:15');
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(page.locator('.partidas li').filter({ hasText: '22:15' })).toHaveCount(1);
  await expect(page.locator('.partidas .dup')).toHaveCount(2); // horário não entra na comparação
  await page.locator('.partidas li').first().getByRole('button', { name: 'Editar ou apagar' }).click();
  await sheet(page).getByRole('button', { name: 'Apagar esta partida' }).click();
  await sheet(page).getByRole('button', { name: 'Apagar' }).click();
  await expect(page.locator('.partidas li')).toHaveCount(1);
  await expect(page.locator('.partidas .dup')).toHaveCount(0);
});

async function oito(page) {
  await exemplo(page);
  await chamada(page);
  await page.locator('summary', { hasText: 'Chegou mais alguém?' }).click();
  for (const n of ['Zeca', 'Maria']) {
    await page.getByRole('button', { name: '+ Pessoa nova' }).click();
    await page.locator('#pf-n').fill(n);
    await sheet(page).getByRole('button', { name: 'Adicionar' }).click();
  }
  await act(page, 'step:times').click();
  await page.getByRole('button', { name: 'Sortear times' }).click();
  await sheet(page).getByRole('button', { name: 'Todos os 8 presentes' }).click();
  await sheet(page).getByRole('button', { name: 'Bora jogar' }).click();
}
async function terminar(page, lado) {
  await page.getByRole('button', { name: 'Terminar partida' }).click();
  await act(page, `fw:${lado}`).click();
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();
}

test('sortear quem sai e os times: cada um fica de fora uma vez antes de repetir', async ({ page }) => {
  await oito(page);
  const fora = [];
  for (let i = 0; i < 4; i++) { // 8 pessoas, 6 vagas
    fora.push(...(await state(page)).Q);
    await terminar(page, 'a');
    await sheet(page).getByRole('button', { name: 'Sortear quem sai e os times' }).click();
    await expect(sheet(page)).toContainText('De fora agora');
    await sheet(page).getByRole('button', { name: 'Bora jogar' }).click();
  }
  expect(new Set(fora).size).toBe(8);
});

/* jogos seguidos de cada um, contando a partida que está em quadra */
const seguidos = (s, id) => {
  const js = [{ a: s.A, b: s.B }, ...s.h], i = js.findIndex(h => !h.a.includes(id) && !h.b.includes(id));
  return i < 0 ? js.length : i;
};

test('confirmar rodízio: do time que perdeu, sai quem jogou mais vezes seguidas', async ({ page }) => {
  await oito(page);
  for (let i = 0; i < 6; i++) {
    const antes = await state(page), lado = i % 2 ? 'b' : 'a', perdeu = i % 2 ? 'A' : 'B';
    await terminar(page, lado);
    await sheet(page).getByRole('button', { name: 'Confirmar rodízio' }).click();
    const depois = await state(page);
    if (antes.st[lado] + 1 >= antes.max) continue; // os dois times saem: outra regra
    const sairam = antes[perdeu].filter(id => depois.Q.includes(id)), ficaram = antes[perdeu].filter(id => !depois.Q.includes(id));
    expect(Math.min(...sairam.map(id => seguidos(antes, id)))).toBeGreaterThanOrEqual(Math.max(...ficaram.map(id => seguidos(antes, id))));
    expect(antes.Q.filter(id => depois.Q.includes(id))).toEqual([]); // quem esperava entrou
  }
});

/* põe o app no placar com esta situação; h vem da partida mais nova pra mais velha */
async function situacao(page, { A, B, Q = [], h = [], per }) {
  await page.evaluate(({ A, B, Q, h, per }) => {
    const s = JSON.parse(localStorage.getItem('quemfica.v1'));
    Object.assign(s, { A, B, Q, per, present: [...A, ...B, ...Q], st: { a: 0, b: 0 }, m: h.length + 1, ev: [], pairs: [], mix: false });
    s.players.forEach(p => { p.fx = false; p.esp = {}; });
    s.h = h.map((x, i) => ({ m: h.length - i, sp: s.sp, sa: 0, sb: 0, w: 'a', q: [], d: '2026-12-10', ...x }));
    localStorage.setItem('quemfica.v1', JSON.stringify(s));
    Storage.prototype.setItem = () => {}; // o app salva ao sair e apagaria a situação montada
  }, { A, B, Q, h, per });
  await page.reload();
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  await act(page, 'step:placar').click();
}
const pares = t => t.flatMap(x => t.filter(y => x < y).map(y => `${x}-${y}`));

test('quem chegou atrasado não sai antes de quem jogou mais vezes seguidas', async ({ page }) => {
  await oito(page);
  const [a, b, c, d, e, f, g, tarde] = (await state(page)).players.map(p => p.id);
  for (let i = 0; i < 6; i++) { // repete: no empate é sorte
    // d, e: 3 seguidos e já descansaram 1 vez; "tarde" chegou agora e fez só este jogo
    await situacao(page, { per: 3, A: [a, b, c], B: [d, e, tarde], Q: [f],
      h: [{ a: [a, b, c], b: [d, e, g], q: [f] }, { a: [a, b, c], b: [d, e, g], q: [f] }, { a: [a, b, c], b: [f, g], q: [d, e] }] });
    await terminar(page, 'a');
    await expect(sheet(page)).toContainText('(3 jogos seguidos)');
    if (!i) await page.screenshot({ path: 'test-results/rodizio.png', animations: 'disabled' });
    await sheet(page).getByRole('button', { name: 'Confirmar rodízio' }).click();
    const s = await state(page);
    expect(s.Q).toHaveLength(1);
    expect([d, e]).toContain(s.Q[0]);
    expect(s.B).toContain(tarde);
  }
});

test('na fila, quem espera há mais tempo entra antes de quem acabou de chegar', async ({ page }) => {
  await oito(page);
  const [a, b, c, d, velho, novo] = (await state(page)).players.map(p => p.id);
  for (let i = 0; i < 5; i++) {
    await situacao(page, { per: 1, A: [a], B: [b], Q: [novo, velho], h: [{ a: [a], b: [c], q: [velho] }, { a: [velho], b: [d], q: [] }] });
    await terminar(page, 'a');
    await sheet(page).getByRole('button', { name: 'Confirmar rodízio' }).click();
    expect((await state(page)).B).toEqual([velho]);
  }
});

test('misturar times evita juntar quem já jogou junto hoje', async ({ page }) => {
  await oito(page);
  const [a, b, c, d] = (await state(page)).players.map(p => p.id);
  for (let i = 0; i < 5; i++) { // 2x2 só tem 3 divisões: duas já foram, sobra uma
    await situacao(page, { per: 2, A: [a, b], B: [c, d], h: [{ a: [a, c], b: [b, d] }] });
    await terminar(page, 'a');
    await sheet(page).getByRole('button', { name: 'Misturar times' }).click();
    const s = await state(page);
    expect([...pares(s.A), ...pares(s.B)].sort()).toEqual([...pares([a, d]), ...pares([b, c])].sort());
  }
});

test('misturar de novo sempre muda os times', async ({ page }) => {
  await oito(page);
  const [a, b, c, d, e] = (await state(page)).players.map(p => p.id);
  await situacao(page, { per: 2, A: [a, b], B: [c, d], Q: [e], h: [{ a: [a, c], b: [b, d], q: [e] }] });
  await terminar(page, 'a');
  await sheet(page).getByRole('button', { name: 'Sortear quem sai e os times' }).click();
  await page.screenshot({ path: 'test-results/sorteio.png', animations: 'disabled' });
  const chave = s => [[...s.A].sort().join(), [...s.B].sort().join()].sort().join('|');
  for (let i = 0; i < 5; i++) {
    const antes = chave(await state(page));
    await sheet(page).getByRole('button', { name: 'Misturar de novo' }).click();
    expect(chave(await state(page))).not.toBe(antes);
  }
});

test('segurança: a CSP vale no app, barra código injetado e não bloqueia nada do uso normal', async ({ page }) => {
  await page.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', e => __csp.push(e.effectiveDirective + ' ' + e.blockedURI)); });
  const r = await page.goto('/');
  expect(r.headers()['content-security-policy']).toContain("frame-ancestors 'self'");
  expect(r.headers()['x-frame-options']).toBe('SAMEORIGIN');
  await exemplo(page);
  await expect(page.locator('.ecard')).toHaveCount(1);
  expect(await page.evaluate(() => __csp)).toEqual([]);
  await page.evaluate(() => { document.getElementById('view').insertAdjacentHTML('beforeend', '<img src="/nada" onerror="window.__rodou=1">'); });
  await expect.poll(() => page.evaluate(() => __csp.length)).toBe(1);
  expect(await page.evaluate(() => window.__rodou)).toBeUndefined();
});

/* ---------- endereço do jogo ---------- */
const comJogos = async (page, evs) => {
  await exemplo(page);
  // antes do app abrir: ao sair da página ele grava de novo o que tem na memória
  await page.addInitScript(evs => { if (sessionStorage.getItem('pronto')) return; sessionStorage.setItem('pronto', '1');
    const s = JSON.parse(localStorage.getItem('quemfica.v1')); s.evs = evs.map((x, i) => ({ ...s.evs[0], id: 'e' + (i + 1), ...x })); localStorage.setItem('quemfica.v1', JSON.stringify(s)); }, evs);
  await page.reload();
};
const LINK = 'https://maps.app.goo.gl/AbC123';

test('endereço: aviso no campo, sem sugestão do navegador', async ({ page }) => {
  await page.getByRole('button', { name: '+ Novo jogo' }).click();
  const dica = page.locator('#evf .dica').first();
  await expect(dica).toContainText('Use o da quadra e evite o de casa: ele vai no convite.');
  await expect(page.locator('#ef-addr')).toHaveAttribute('autocomplete', 'off');
  await expect(dica.locator('.once')).toBeHidden(); // toda semana não apaga
  await page.locator('#ef-rep').selectOption('uma');
  await expect(dica.locator('.once')).toHaveText('Ele é apagado 30 dias depois do jogo.');
});

test('endereço: jogo já criado abre no Maps, e sem grupo o convite leva endereço e link', async ({ page }) => {
  await comJogos(page, [{ n: 'Com link', addr: 'Rua A, 10 ' + LINK }, { n: 'Só rua', addr: 'Rua B, 20' }]);
  await page.getByRole('button', { name: /Com link/ }).click();
  await expect(page.locator('.addr')).toContainText('Rua A, 10');
  await expect(page.getByRole('link', { name: 'Abrir no mapa' })).toHaveAttribute('href', LINK);
  await page.getByRole('button', { name: 'Convidar a galera' }).click();
  await expect(page.locator('.bubble')).toContainText(`Quadra de areia (Rua A, 10) Mapa: ${LINK}`);
  await sheet(page).getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: '← Jogos' }).click();
  await page.getByRole('button', { name: /Só rua/ }).click();
  const url = new URL(await page.getByRole('link', { name: 'Abrir no mapa' }).getAttribute('href'));
  expect(url.searchParams.get('query')).toBe('Quadra de areia, Rua B, 20');
});

test('endereço: some 30 dias depois do jogo de uma vez; semanal e recente ficam', async ({ page }) => {
  const addr = 'Rua A, 10 ' + LINK;
  await comJogos(page, [{ n: 'Velho', addr, date: '2026-11-10' }, { n: 'Recente', addr, date: '2026-11-11' }, { n: 'Semanal', addr, rep: true, date: '2026-01-01' }, { n: 'Sem data', addr, date: '' }]);
  await expect(page.locator('.ecard').first()).toBeVisible();
  const s = await state(page); // já gravado no aparelho, sem precisar tocar em nada
  expect(s.evs.map(e => [e.n, e.addr])).toEqual([['Velho', ''], ['Recente', addr], ['Semanal', addr], ['Sem data', addr]]);
  expect(s.evs[0].loc).toBe('Quadra de areia');
  await page.getByRole('button', { name: /Velho/ }).click();
  await expect(page.locator('.addr')).toContainText('Quadra de areiaEndereço de jogo antigo não fica guardado');
});

test('Pix: sem grupo, sai do jogo antigo de uma vez ao abrir o app', async ({ page }) => {
  const pix = { pay: 'per', val: 5, pix: 'a@b.co', pixn: 'Ana', pixc: 'Natal' };
  await comJogos(page, [{ n: 'Velho', ...pix, date: '2026-11-10' }, { n: 'Ontem', ...pix, date: '2026-12-09' }, { n: 'Semanal', ...pix, rep: true, date: '2026-01-01' }]);
  await expect(page.locator('.ecard').first()).toBeVisible();
  expect((await state(page)).evs.map(e => [e.n, e.pix, e.pixn, e.pixc])).toEqual([['Velho', '', '', ''], ['Ontem', 'a@b.co', 'Ana', 'Natal'], ['Semanal', 'a@b.co', 'Ana', 'Natal']]);
});
