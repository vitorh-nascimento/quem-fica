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
  await act(page, 'demo').click();
  await act(page, 'demook').click();
  await act(page, 'tab:agenda').click();
}
/* abre o jogo do exemplo e começa com quem chegou (tirando os nomes em `faltou`) */
async function chamada(page, faltou = []) {
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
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

  await page.getByText('Local, regras e mais').click();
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
  await page.getByRole('button', { name: '← Agenda' }).click();
  await expect(page.locator('.ecard.cx')).toContainText('Cancelado');
  await expect(page.locator('.ecard.cx')).not.toContainText('Marcar presença');
});

test('chamada leva pra Times; tirar, pôr e pessoa nova', async ({ page }) => {
  await exemplo(page);
  await chamada(page, ['Ana']);
  await expect(act(page, 'tab:times')).toHaveClass(/on/);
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
  await page.getByRole('button', { name: 'Fazer a chamada e começar o jogo' }).click();
  await sheet(page).getByRole('button', { name: /Ana/ }).click();
  await sheet(page).getByRole('button', { name: /^Começar com 6/ }).click();
  expect(await furos('Ana')).toBe(0);
  // falta de novo, organizador tira pelo cadastro
  await act(page, 'tab:agenda').click();
  await chamada(page, ['Bruno', 'Carla']);
  await act(page, 'tab:galera').click();
  await act(page, 'grpo:local').click();
  await page.getByRole('button', { name: /^Bruno/ }).click();
  await expect(sheet(page)).toContainText('1 falta');
  await sheet(page).getByRole('button', { name: 'Tirar uma' }).click();
  await expect(sheet(page)).not.toContainText('1 falta');
  expect(await furos('Bruno')).toBe(0);
  await act(page, 'close').click();
  // excluir o jogo não apaga a falta da Carla
  await act(page, 'tab:agenda').click();
  await page.getByRole('button', { name: /Vôlei na areia/ }).click();
  await page.locator('details.more summary').click();
  await page.getByRole('button', { name: 'Excluir este jogo' }).click();
  await sheet(page).getByRole('button', { name: 'Excluir', exact: true }).click();
  expect(await furos('Carla')).toBe(1);
});

test('sorteio aleatório, sem nível', async ({ page }) => {
  await exemplo(page);
  await chamada(page);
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
  await act(page, 'editp:1').click();
  await expect(sheet(page)).toContainText('O sorteio é aleatório');
  await expect(sheet(page)).not.toContainText(/nível/i);
});

test('sorteio: fixos caem um em cada time', async ({ page }) => {
  await exemplo(page);
  for (const n of ['Ana', 'Bruno']) {
    await act(page, 'tab:galera').click();
    await act(page, 'grpo:local').click();
    await page.getByRole('button', { name: new RegExp('^' + n) }).click();
    await page.locator('#pf-fx-volei').check();
    await sheet(page).getByRole('button', { name: 'Salvar' }).click();
  }
  await act(page, 'tab:agenda').click();
  await chamada(page);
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
  await act(page, 'tab:regras').click();
  await act(page, 'per:-1').click();
  await act(page, 'per:-1').click();
  await act(page, 'tab:agenda').click();
  await chamada(page, ['Diego', 'Elisa', 'Felipe']);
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
  await act(page, 'fin:a').click();
  await expect(sheet(page)).toContainText('Laranja venceu 1 × 0');
  await expect(sheet(page)).toContainText('Zeca'); // entra no lugar de quem perdeu
  await sheet(page).getByRole('button', { name: 'Confirmar rodízio' }).click();
  await expect(aviso(page)).toContainText('Laranja fica (1ª seguida). Entram: Zeca. Continuam do Azul');
  await expect(page.locator('.meta')).toContainText('Partida 2 de hoje');
  const s = await state(page);
  expect(s.B).toContain(s.players.find(p => p.n === 'Zeca').id);
  expect(s.Q).toHaveLength(1); // só 1 esperava: 2 do Azul continuam (sorteio) e 1 vai pra fila

  // corrigir em Times › Partidas de hoje
  await act(page, 'tab:times').click();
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

test('Grupo: meus grupos › galera › posição e fixo por esporte', async ({ page }) => {
  await exemplo(page);
  await act(page, 'tab:galera').click();
  await expect(page.getByRole('heading', { name: 'Meus grupos' })).toBeVisible();
  await act(page, 'grpo:local').click();
  await expect(page.getByRole('heading', { name: 'Galera deste aparelho' })).toBeVisible();
  await expect(page.locator('.roster li')).toHaveCount(6);

  await page.getByRole('button', { name: /^Ana/ }).click();
  await expect(sheet(page).locator('.espseg button')).toHaveText(['Vôlei', 'Futebol', 'Basquete', 'Futevôlei']);
  await page.locator('#pf-p-volei').fill('Levantadora');
  await page.locator('#pf-fx-volei').check();
  await sheet(page).getByRole('button', { name: 'Futebol' }).click();
  await expect(page.locator('#pf-p-volei')).toBeHidden();
  await page.locator('#pf-p-futebol').fill('Goleira');
  await page.locator('#pf-fx-futebol').check();
  await sheet(page).getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByRole('button', { name: /^Ana/ })).toContainText('Levantadora · fixo');
  await act(page, 'sport:futebol').click();
  await expect(page.getByRole('button', { name: /^Ana/ })).toContainText('Goleira · fixo');
  await act(page, 'sport:basquete').click();
  await expect(page.getByRole('button', { name: /^Ana/ })).not.toContainText('fixo');
});

test('cor por esporte: body[data-sp] muda com o esporte', async ({ page }) => {
  await act(page, 'tab:times').click();
  await expect(page.locator('body')).toHaveAttribute('data-sp', 'volei');
  const cor = () => page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--sp'));
  const volei = await cor();
  await act(page, 'sport:futebol').click();
  await expect(page.locator('body')).toHaveAttribute('data-sp', 'futebol');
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
    await page.getByRole('button', { name: 'Sortear times' }).click();
    await page.keyboard.press('Escape');
    await tela('times');
    await page.locator('#view').evaluate(v => v.scrollTop = v.scrollHeight);
    await expect(page).toHaveScreenshot(`times-fim-${tema}.png`);
    await act(page, 'tab:jogo').click();
    await act(page, 'add:a:1').click();
    await page.keyboard.press('Escape');
    await tela('placar');
    await act(page, 'tab:galera').click();
    await act(page, 'grpo:local').click();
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
