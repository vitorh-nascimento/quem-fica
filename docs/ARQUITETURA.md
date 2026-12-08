# Arquitetura

## Resumo

O Quem Fica é um **PWA estático**: HTML, CSS e JavaScript puros, sem framework e sem etapa de build.
A Vercel só serve os arquivos da pasta `web/`. Toda a lógica roda no navegador e o estado fica salvo no próprio aparelho.

```
Celular (Safari / Chrome)
 ├─ index.html + styles.css + app.js   ← interface e regras
 ├─ localStorage "quemfica.v1"         ← todos os dados
 └─ sw.js                              ← cache pra funcionar offline
        ▲
        │ HTTPS (só arquivos estáticos)
 Vercel (CDN) ── deploy a cada push no GitHub
```

## Decisões

| Decisão | Por quê |
| --- | --- |
| App web (PWA) no lugar de APK | Um link funciona no iPhone e no Android. Sem App Store, sem conta de desenvolvedor, sem instalar arquivo. |
| Sem framework nem build | O app é pequeno (~600 linhas de JS). Sem dependências não há o que quebrar nem atualizar, e qualquer servidor estático serve. Reavaliar quando entrar backend (ver roadmap). |
| Dados só no aparelho (localStorage) | A v1 é pra o organizador usar sozinho, sem login. Não existe servidor guardando dado de ninguém. |
| Backup em arquivo JSON | Única forma de levar os dados pra outro celular enquanto não há servidor. Também protege contra o Safari limpar o armazenamento. |
| Vercel | Deploy automático pelo GitHub, HTTPS e CDN de graça, prévia por pull request. Como o app é estático, trocar de hospedagem (Netlify, Cloudflare Pages, GitHub Pages) é só apontar pra pasta `web/`. |
| Capacitor/Android removido | O PWA instalado cobre o Android. O wrapper nativo está no histórico do git (commit `b0564c3`) se um dia precisar ir pra loja. |

## Arquivos de `web/`

| Arquivo | Papel |
| --- | --- |
| `index.html` | Casca: cabeçalho, área da tela, barra de abas e o contêiner dos modais. Metatags de PWA e iPhone. |
| `styles.css` | Visual. Cores claras e escuras em variáveis CSS (`--ld*`), sem `light-dark()`, pra funcionar no iOS 16. |
| `app.js` | Estado, regras, telas e eventos. Detalhes abaixo. |
| `sw.js` | Service worker: guarda os arquivos e responde do cache, atualizando em segundo plano. |
| `manifest.webmanifest` | Nome, ícones e cores pra instalar como app. |
| `icons/` | Ícone em SVG e PNGs (192, 512, maskable, apple-touch-icon). |
| `fonts/` | Barlow e Barlow Condensed locais (sem Google Fonts: offline e sem rastreio). |

## Como o `app.js` funciona

- **Um estado só**, o objeto `S`, salvo inteiro em `localStorage['quemfica.v1']` a cada ação (`save()`).
- **Renderização por string:** cada aba é uma função (`vAgenda`, `vGalera`, `vTimes`, `vJogo`, `vStats`, `vRegras`) que devolve HTML. `render()` troca o conteúdo da tela.
- **Um único ouvinte de clique:** todo botão tem `data-act="acao:arg1:arg2"`, e um `switch` decide o que fazer, depois `save()` e `render()`.
- **Modais** são bottom sheets abertos com `openSheet(titulo, html)`.
- **Voltar** (botão do Android e do navegador) usa a History API: fecha o modal, sai do jogo aberto, volta pra Agenda e, na Agenda, deixa sair do app.
- **Migrações:** `migrate()` completa campos que versões antigas não tinham. Mudou o formato? Adicione o padrão ali, nunca apague campo.

### Modelo de dados (`S`)

| Campo | Conteúdo |
| --- | --- |
| `players[]` | `{id, n (nome), l (nível 1–5), p (posição), g ('F'/'M'/''), fx (fixo), mensal, mok (mensalidade em dia), furos}` |
| `evs[]` | Jogos da agenda: `{id, n, sp, rep (semanal), dow, date (aaaa-mm-dd), t, f (hh:mm), loc, addr, vagas, min, pay ('free'/'per'/'mensal'), val, mval, prazo (h), paid{}, conf[], wait[], no[]}` |
| `present[]`, `A[]`, `B[]`, `Q[]` | Presentes do dia, time Laranja, time Azul e fila, por id de jogador. |
| `ev[]`, `h[]` | Lances (pontos e estatísticas) e histórico de partidas. |
| `sp`, `per`, `rule`, `max`, `tgt{}`, `by2{}`, `dur{}` | Esporte atual e regras: jogadores por time, fila ou sorteio, vitórias seguidas, placar, vira de 2, tempo. |
| `mix`, `pairs[]`, `house{}` | Times mistos, regras de dupla e regras da casa por esporte. |
| `tab`, `evOpen`, `toast`, `noInstall` | Estado da interface. |

Valores em dinheiro são números em reais (`12.5`) e só viram texto na tela (`R$ 12,50`). Datas são guardadas como `aaaa-mm-dd`.

## Cuidados com o iPhone

- O Safari apaga o armazenamento de **sites** que ficam 7 dias sem visita. App **adicionado à tela de início** não sofre isso. Por isso a Agenda mostra no iPhone a instrução de instalar, e o app pede armazenamento persistente (`navigator.storage.persist`).
- Campos de texto com fonte de 16px, pra o Safari não dar zoom ao digitar.
- Áreas seguras (notch e barra de gestos) com `env(safe-area-inset-*)`.
- Links externos (WhatsApp, Maps, Google Agenda) abrem fora do app.

## Offline e atualização

`sw.js` guarda os arquivos do app no primeiro acesso. Depois, cada pedido é respondido do cache na hora e o arquivo é baixado de novo em segundo plano.
Uma versão nova aparece na **segunda** abertura depois do deploy. Mudou a lista de arquivos? Suba `VERSION`, e o cache antigo é apagado.

## Testar

- Local: `python -m http.server 5173 --directory web`, navegador em tamanho de celular (390×844).
- Offline e instalação só funcionam em HTTPS: use o link de prévia da Vercel.
- Antes de lançar, abra num iPhone de verdade: Safari normal e app instalado.
