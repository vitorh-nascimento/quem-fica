# Arquitetura

## Resumo

O Quem Fica é um **PWA estático**: HTML, CSS e JavaScript puros, sem framework e sem etapa de build.
O Firebase Hosting só serve os arquivos da pasta `web/`. Toda a lógica roda no navegador.

O app abre sempre na lista de jogos. A conta é opcional e a tela de entrada só aparece pra quem abre um convite ou pede pra entrar. No primeiro uso o app começa vazio; "Carregar exemplo" (Grupo › Ajustes) usa só nomes inventados.

Há dois modos:

- **Sem conta:** o estado fica só no aparelho (como na v0.3).
- **Grupo (com Firebase ligado):** login com Google e os dados do grupo no Firestore, ao vivo pra todo mundo.
  O navegador conversa direto com o Firebase; não existe servidor nosso.

```
Celular (Safari / Chrome)
 ├─ index.html + styles.css + app.js   ← interface e regras
 ├─ cloud.js                           ← login e sincronização (só no modo grupo)
 ├─ localStorage / cache do Firestore  ← dados, funcionam offline
 └─ sw.js                              ← cache dos arquivos
        ▲                         ▲
        │ arquivos estáticos      │ login e dados
 Firebase Hosting (CDN)     Firebase (Auth + Firestore)
```

## Decisões

| Decisão | Por quê |
| --- | --- |
| App web (PWA) no lugar de APK | Um link funciona no iPhone e no Android. Sem App Store, sem conta de desenvolvedor, sem instalar arquivo. |
| Sem framework nem build | O app é pequeno (~950 linhas de JS). Sem dependências não há o que quebrar nem atualizar, e qualquer servidor estático serve. Reavaliar quando entrar backend (ver roadmap). |
| Modo sem conta continua existindo | Quem só quer anotar o próprio jogo não precisa de login. Também é o modo quando o Firebase não está configurado. |
| Firebase (Auth + Firestore) | Login com Google pronto, banco com tempo real e cache offline no próprio SDK, regras de acesso no servidor e plano grátis folgado. Carregado como módulo ES do CDN do Google: continua sem build. Escolhido no lugar do Supabase porque o modo offline e o login no iPhone saem prontos. |
| Backup em arquivo JSON | Única forma de levar os dados pra outro celular enquanto não há servidor. Também protege contra o Safari limpar o armazenamento. |
| Firebase Hosting | Mesmo lugar do login e do banco, HTTPS e CDN de graça. Publica por comando. A Vercel ficou só com o desvio do endereço antigo (`desvio/`). Como o app é estático, trocar de hospedagem (Netlify, Cloudflare Pages, GitHub Pages) é só apontar pra pasta `web/`. |
| Capacitor/Android removido | O PWA instalado cobre o Android. O wrapper nativo está no histórico do git (commit `b0564c3`) se um dia precisar ir pra loja. |

## Arquivos de `web/`

| Arquivo | Papel |
| --- | --- |
| `index.html` | Casca: cabeçalho, área da tela, barra de abas e o contêiner dos modais. Metatags de PWA e iPhone. |
| `privacidade.html` | Política de privacidade e como excluir a conta. Abre em `/privacidade`. Mudou o que o app guarda? Mude aqui também. |
| `termos.html` | Termos de uso. Abre em `/termos`. Mudança importante aqui ou na política: troque a data em `window.QF_TERMOS` (`app.js`) e no topo da página, e o app pede o aceite de novo. |
| `styles.css` | Visual. Cores claras e escuras em variáveis CSS (`--ld*`), sem `light-dark()`, pra funcionar no iOS 16. |
| `app.js` | Estado, regras, telas e eventos. Detalhes abaixo. |
| `movimento.js` | Animações e sons. O `app.js` chama `gesto(nome, detalhe)` depois de um toque. Sem este arquivo, o app funciona igual. O som é gerado no navegador (Web Audio) e a escolha do botão **Som** fica só no aparelho. |
| `palavroes.js` | Filtro de palavrões: a lista e a função `QF_PALAVRAO(texto)`. No `app.js`, `barra()` avisa ao lado do campo, e `TEXTOS` diz quais campos cada formulário confere. Roda só no aparelho; as regras do Firestore não barram palavrão. |
| `cloud.js` | Módulo que liga o Firebase: login, grupo, convite, membros e sincronização. Expõe `window.QF_CLOUD` e avisa o `app.js` pelo evento `qfcloud`. |
| `firebase-config.js` | Configuração pública do projeto Firebase. `null` = modo sem conta. Ver [FIREBASE.md](FIREBASE.md). |
| `sw.js` | Service worker: busca a versão nova na rede e usa o cache quando não há internet. |
| `manifest.webmanifest` | Nome, ícones e cores pra instalar como app. |
| `icons/` | Ícone em SVG e PNGs (192, 512, maskable, apple-touch-icon). |
| `fonts/` | Barlow e Barlow Condensed locais (sem Google Fonts: offline e sem rastreio). |

## Como o `app.js` funciona

- **Um estado só**, o objeto `S`, salvo inteiro em `localStorage['quemfica.v1']` a cada ação (`save()`).
- **Renderização por string:** são duas abas, `vAgenda` (Jogos) e `vGalera` (Grupo: pessoas, ranking e ajustes), e `render()` troca o conteúdo da tela. Com um jogo aberto, `vEvento` mostra o passo `S.step`: Presença (`vPresenca`), Chamada (`presBlock`), Times (`vTimes`), Placar (`vJogo`), Ranking (`pontos` e `vStats`) e Regras (`vRegras`).
- **Um jogo ao vivo por vez:** a chamada grava o id dele em `S.live` (zera no dia seguinte). Times, fila e placar são dele, e cada lance e partida guarda esse id em `jg`, usado no ranking do jogo.
- **Um único ouvinte de clique:** todo botão tem `data-act="acao:arg1:arg2"`, e um `switch` decide o que fazer, depois `save()` e `render()`.
- **Modais** são bottom sheets abertos com `openSheet(titulo, html)`.
- **Como se joga:** `openComo(esporte)` abre o modal com os textos de `COMO` e as regras da casa (`S.house`). Quem lê pode trocar de esporte: isso não muda `S.sp` nem grava nada.
- **Voltar** (botão do Android e do navegador) usa a History API: fecha o modal, sai do jogo aberto, volta pra Jogos e, em Jogos, deixa sair do app.
- **Migrações:** `migrate()` completa campos que versões antigas não tinham. Mudou o formato? Adicione o padrão ali, nunca apague campo.

### Fontes de "Como se joga"

Textos conferidos em 29/12/2026. Mudou o livro? Confira `COMO`, em `app.js`.

| Esporte | Livro |
| --- | --- |
| Vôlei | [FIVB, vôlei 2025-2028](https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf) e [vôlei de praia 2025-2028](https://www.fivb.com/wp-content/uploads/2025/02/FIVB-BeachVolleyball_Rules2025_2028-EN-v01.pdf) |
| Futevôlei | [Regras oficiais 2019](https://futevoleisp.com.br/wp-content/uploads/2021/04/REGRAS-OFICIAIS-2019.pdf), a edição mais nova encontrada |
| Society | [CBF7S 2025](https://www.ligacedro.com.br/files/esportes/arquivo_12.pdf), comparado com [CBF7 2019](https://cbf7.com.br/Documentos/Livro%20de%20Regras%20FUT7.pdf) e [FIFO7S](https://futebol7go.com.br/wp-content/uploads/REGRAS-OFICIAS-FUTEBOL-SETE-SOCIETY.pdf). Diferença: gol de lateral que toca no goleiro não vale nos dois primeiros e vale no FIFO7S. Os livros não citam impedimento. |
| Campo | [IFAB 2026/27](https://downloads.theifab.com/downloads/laws-of-the-game-202627-double-pages?l=en) |
| Futsal | [CBFS 2025](https://lnfoficial.com.br/media/2025/02/Livro-de-Regras-2025-CBFS.pdf), a edição mais nova encontrada |
| Basquete | [FIBA 2026](https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-v1-0.pdf) e [FIBA 3x3 2026](https://www.japanbasketball.jp/files/referee/rule/2026_3x3rule.pdf) |

### Modelo de dados (`S`)

| Campo | Conteúdo |
| --- | --- |
| `players[]` | `{id, n (nome), l (nível antigo, não é mais usado), p (posição), esp ({esporte: {p, fx}}: posição e fixo por esporte), g ('F'/'M'/''), fx (fixo), mensal, mok (mensalidade em dia), furos}` |
| `evs[]` | Jogos da agenda: `{id, n, sp, rep (semanal), dow, date (aaaa-mm-dd), t, f (hh:mm), loc, addr, vagas, min, pay ('free'/'per'/'mensal'), val, mval, prazo (h), paid{}, cx[] (datas canceladas), by (uid de quem criou, se não foi o organizador)}` |
| `pres{}` | Respostas de presença por ocorrência (abaixo). |
| `present[]`, `A[]`, `B[]`, `Q[]` | Presentes do dia, time Laranja, time Azul e fila, por id de jogador. |
| `fora[]` | Quem parou de jogar hoje, por id. Zera na chamada e na virada do dia. Só quem organiza grava. |
| `md{}` | Melhor de 3 por esporte (`{volei: 3}`). A contagem de jogos não é gravada: `serie()` calcula pelo histórico do dia, porque quem só marca o placar não pode gravar campo novo. |
| `ev[]`, `h[]` | Lances (pontos e estatísticas) e histórico de partidas. |
| `sp`, `per`, `rule`, `max`, `tgt{}`, `by2{}`, `dur{}` | Esporte atual e regras: jogadores por time, fila ou sorteio, vitórias seguidas, placar, vira de 2, tempo. |
| `saiu{d, m, p}` | Quem saiu no dia `d` e em que partida (`m[id]`). `p` guarda quem está na fila e pediu pra não entrar na próxima (`{m: partida, ids}`); `r` guarda quem descansa na partida atual, para o Sortear e o Completar não chamarem. Descansar 1 partida é só ir pro fim de `Q`. Segura a contagem da melhor de 3 e faz `fora[]` valer só naquele dia. |
| `mix`, `pairs[]`, `house{}` | Times mistos, regras de dupla e regras da casa por esporte. |
| `live` | Id do jogo que está rolando hoje (vai pra nuvem). |
| `tab`, `evOpen`, `step`, `toast`, `noInstall` | Estado da interface. |

Presença é guardada em `pres`, por ocorrência do jogo: `pres["<idDoJogo>@aaaa-mm-dd"][idJogador] = {s: 'vai'|'nao', at, late}`.
Jogo semanal ganha uma ocorrência nova toda semana, então a lista zera sozinha.
As listas `conf`, `wait` e `no` de cada jogo são calculadas (`derive`): quem chegou primeiro entra, e mensalista tem prioridade quando lota.

Valores em dinheiro são números em reais (`12.5`) e só viram texto na tela (`R$ 12,50`). Datas são guardadas como `aaaa-mm-dd`.

## Modo grupo (Firebase)

### Banco (Firestore)

| Documento | Conteúdo | Quem escreve |
| --- | --- | --- |
| `usuarios/{uid}` | `{grupos[], atual, nomes{}, termos{v, em}}`: grupos da pessoa e aceite dos termos (versão e hora do servidor) | a própria pessoa |
| `convites/{token}` | `{gid, nome}`. O token é o segredo do link e só abre enquanto for o convite atual do grupo. Trocado, vira `{gid, desativado: true}` e fica lá: ninguém apaga nem reaproveita. | organizador |
| `grupos/{gid}` | `{nome, dono, admins[], membros[], perfis{uid: {nome, foto, pid}}, convite, dados}`. `dados` é o estado `S` sem o que é do aparelho nem do dia. | organizador; membro só o próprio perfil e entrar/sair |
| `grupos/{gid}/dias/{aaaa-mm-dd}` | `{ev[], h[]}`: lances e partidas do dia | organizador; quem marca o placar, só hoje e um lance ou partida por vez |
| `grupos/{gid}/presencas/{ocorrência}` | `{r: {idJogador: {s, at, late}}}` | organizador de todos; membro só a própria resposta |

As regras estão em `firestore.rules`. O app esconde os botões, mas quem garante são as regras.

### Papéis

- **Dono:** criou o grupo ou recebeu de quem era dono. Não pode ser tirado. Só passa o grupo adiante ao excluir a própria conta.
- **Organiza (admins):** mexe em tudo: jogadores, níveis, jogos, times, placar, regras e membros.
- **Joga:** vê tudo, toca em **Vou / Não vou** e escolhe qual jogador da lista é ("Quem sou eu") ou se acrescenta com o próprio nome.
  Cria jogo e edita, cancela ou exclui só os jogos que criou (`by` = uid): `cloud.js` `saveEv` grava só aquele item de `dados.evs`
  e manda `jogoPos` (a posição dele), que as regras usam pra conferir que o resto da lista não mudou e pra deixar apagar as presenças desse jogo.

### Excluir a conta

`deletePlan` diz o que acontece com cada grupo e `deleteAccount` faz (`cloud.js`). Tudo roda no navegador, dentro das regras:

1. O Firebase só apaga o login de quem entrou há menos de 5 minutos, então o app confirma a conta com o Google **antes** de apagar qualquer coisa.
2. Em cada grupo que continua: tira o Pix dos jogos com `by` da pessoa, as respostas dela em `presencas`, o nome em `dados.players` e o perfil.
   Sem ser organizador, isso passa por `tiraMeuNome()` nas regras (`jogadorPos` diz qual nome sai).
3. Dono com outras pessoas escolhe quem fica (`passaDono()` nas regras: alguém do grupo, com conta e que não é visitante) ou apaga pra todo mundo.
4. Grupo apagado: primeiro saem as pessoas e o convite é desativado, depois `presencas` e `dias`, e por último o grupo.
5. Por fim `usuarios/{uid}`, o login e o cache do Firestore no aparelho. O modo sem conta (`quemfica.v1`) só é apagado se a pessoa marcar.

Se parar no meio, dá pra repetir: o que já foi feito não volta a aparecer.
Jogo criado por organizador não tem `by`, então o Pix dele não é apagado sozinho. A tela avisa.

### Como sincroniza

- `cloud.js` escuta o grupo, os dias e as presenças (`onSnapshot`) e o `app.js` remonta `S` a partir disso.
- Quando o organizador salva, `cloud.js` compara com o último envio e grava só o que mudou.
- Excluir um jogo (ou mudar o dia dele) apaga também os documentos de `presencas` daquela ocorrência (`dropPres` / `saveEv`).
- Endereço de jogo de "Uma vez" é apagado 30 dias depois. `migrate()` tira do que está na tela; no banco, o app de quem organiza chama `limpaEnderecos` ao abrir o grupo (só o grupo aberto), numa transação que lê do servidor. Não há servidor nosso: se ninguém que organiza abrir o grupo, o endereço continua no banco.
- Pix de jogo de "Uma vez" (`pix`, `pixn`, `pixc`) é apagado a partir do dia seguinte, se todos os confirmados estiverem como Pago, ou 30 dias depois. No banco, o app de quem organiza chama `limpaPix` uma vez por abertura do grupo, e não a cada mudança: assim um **Pago** marcado por engano ainda pode ser desfeito. A transação lê jogo, pagamentos e respostas do servidor. Sem grupo, quem apaga é `migrate()`.
- A chave Pix fica no jogo e todo membro lê, inclusive visitante. A tela mostra só um pedaço (`pixMask`), mas isso não é proteção no banco: o copia e cola leva a chave inteira. Decisão da issue 25: não separar por enquanto, porque quem tem o convite pode entrar, tocar em **Vou** e ler do mesmo jeito.
- O convite do grupo não leva endereço nem link do Maps (`inviteTxt`). Todo membro, inclusive visitante, ainda lê todos os jogos no banco. Separar o endereço por jogo não basta: o visitante escolhe o jogo dele (`perfis[uid].jogo`) e o mesmo link serve pra qualquer jogo. Precisa de um convite por jogo.
- O cache do Firestore guarda tudo no aparelho: sem internet o app abre e as mudanças sobem quando a conexão volta.
- Login: popup no computador, redirecionamento no celular e no app instalado.

## Cuidados com o iPhone

- O Safari apaga o armazenamento de **sites** que ficam 7 dias sem visita. App **adicionado à tela de início** não sofre isso. Por isso a Agenda mostra no iPhone a instrução de instalar, e o app pede armazenamento persistente (`navigator.storage.persist`).
- Campos de texto com fonte de 16px, pra o Safari não dar zoom ao digitar.
- Áreas seguras (notch e barra de gestos) com `env(safe-area-inset-*)`.
- Links externos (WhatsApp, Maps, Google Agenda) abrem fora do app.

## Offline e atualização

`sw.js` guarda os arquivos do app no primeiro acesso. Com internet, eles vêm sempre da rede, então a versão nova aparece logo na abertura;
sem internet, ou se a rede demorar mais de 3 s, vêm do cache. Fontes e ícones saem sempre do cache. Mudou a lista de arquivos? Suba `VERSION`, e o cache antigo é apagado.

## Testes

Automatizados com Playwright, no modo sem conta (dados no `localStorage`). O teste troca o `firebase-config.js` por `null`,
então nunca fala com o Firebase de verdade. Sobe sozinho o `node tests/servidor.mjs`.

- Primeira vez: `npm install` e `npx playwright install chromium`.
- Rodar: `npm test`. Um teste só: `npx playwright test -g "placar"`.
- Os testes rodam com os cabeçalhos do `firebase.json`. Endereço externo novo (script, chamada, imagem) precisa entrar na `Content-Security-Policy` de lá, senão o navegador bloqueia. As páginas `/__/` (login do Google) ficam fora dela de propósito.
- Regras do Firestore: `npm run test:regras` (precisa de Java 25).
- No GitHub, os dois rodam sozinhos em cada pull request e em cada push na `main` (`.github/workflows/testes.yml`). Falhou uma tela? As imagens ficam no artefato `telas-que-falharam`.
- Cobre: agenda (criar, presença, cancelar/desfazer, excluir), chamada, quem está no jogo, sorteio (aleatório, fixos, ímpar,
  menos de 2), editar jogo, placar e rodízio, corrigir/apagar partida, aba Grupo e posição por esporte, cor por esporte, atrasado e convidado,
  pontos do ranking, terminar partida com e sem placar.
- Telas: `tests/telas/*.png` (Agenda, Times, Placar e Grupo em 375×812, claro e escuro), com data e sorteio fixos.
  Mudou o visual de propósito? Confira as imagens e rode `npm test -- --update-snapshots`.
- Modo grupo: `tests/membro.spec.js` troca o `cloud.js` por um `QF_CLOUD` falso (organizador ou quem só joga) e confere o que aparece
  e o que o app manda gravar (`setEsp`, `saveEv`, `dropPres`, `deleteAccount`).

## Testar à mão

- Local: `python -m http.server 5173 --directory web`, navegador em tamanho de celular (390×844).
- Offline e instalação só funcionam em HTTPS: use o endereço publicado.
- Antes de lançar, abra num iPhone de verdade: Safari normal e app instalado.
- Modo grupo sem projeto de verdade: emuladores do Firebase e `?emu` no endereço. Passo a passo em [FIREBASE.md](FIREBASE.md).
