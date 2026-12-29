# Quem Fica

App web para organizar a resenha de vôlei, futebol, basquete e futevôlei:
agenda dos jogos, quem vai, sorteio de times com rodízio, placar, ranking e regras do grupo.

**Abrir o app:** https://quem-fica.web.app

Roda no navegador de qualquer celular (iPhone e Android) e pode ser instalado na tela de início como um app.
É todo em português do Brasil: R$ 12,50, datas dd/mm e horário 24h.

## Como está hoje (v0.13)

- **Grupo com login Google:** o organizador cria o grupo, manda o link de convite no WhatsApp
  e cada um confirma presença pelo próprio celular. A lista atualiza ao vivo pra todo mundo.
- **Confirmar só com o nome:** quem recebe o link de um jogo entra nele sem conta Google.
- **Tudo dentro do jogo:** presença, chamada, times, placar, ranking e regras. Dá pra editar o jogo ou cancelar só a semana.
- **Times:** sorteio que respeita fixos, times mistos e duplas e evita repetir parceiros do dia, ou montagem na mão.
- **Rodízio:** sai quem está há mais jogos seguidos sem descansar, e o app mostra o motivo.
- **Descansar:** quem pede fica fora de 1 partida e volta sozinho pro fim da fila, sem falta.
- **Melhor de 3:** os times só trocam com 2 vitórias. Também dá pra repetir os times uma vez ou zerar o placar.
- **Placar e ranking:** lances por pessoa, histórico de partidas e pontos por vitória, dia jogado e falta.
- **Pix no jogo:** copia e cola com o valor certo. O dinheiro vai direto pra quem organiza, sem passar pelo app.
- **Permissões:** o dono, quem organiza, quem joga e quem entrou só pra um jogo podem coisas diferentes, e as regras do banco garantem isso.
- **Sem conta**, se preferir: os dados ficam só no aparelho, com backup em arquivo.
- Funciona sem internet depois da primeira visita.

O que mudou em cada versão: [docs/NOVIDADES.md](docs/NOVIDADES.md).

## Privacidade

Sem anúncios e sem ferramenta de análise de uso. A [política de privacidade](https://quem-fica.web.app/privacidade) diz o que o app guarda e quem vê.
A conta e os dados podem ser excluídos no próprio app, em **Grupo › Ajustes › Excluir minha conta**.
Quem é dono de um grupo com outras pessoas escolhe entre passar o grupo pra alguém ou apagar.

O login e o banco usam Firebase. Pra ligar, siga [docs/FIREBASE.md](docs/FIREBASE.md); enquanto não ligar, o app roda no modo sem conta.
Próximos passos em [docs/ROADMAP.md](docs/ROADMAP.md).

## Estrutura

```
web/                 o app (é isso que vai pro ar)
  index.html         casca da página
  privacidade.html   política de privacidade e exclusão de conta
  termos.html        termos de uso
  styles.css         visual
  app.js             toda a lógica
  movimento.js       animações e sons
  palavroes.js       filtro de palavrões
  cloud.js           login Google e sincronização (Firebase)
  firebase-config.js configuração pública do Firebase (null = sem conta)
  sw.js              service worker (offline)
  manifest.webmanifest
  icons/  fonts/
prototipo/           protótipo antigo com demo automática (congelado)
docs/                arquitetura, novidades, roadmap e passo a passo do Firebase
tests/               testes das telas (Playwright)
tests-regras/        testes das regras do banco
functions/           avisos no celular (ainda desligados)
firestore.rules      quem pode ler e escrever o quê no banco
firebase.json        hospedagem, regras e emuladores do Firebase
desvio/              página do endereço antigo, que leva para o novo
vercel.json          publica a pasta desvio/ na Vercel
```

Detalhes técnicos e decisões: [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Rodar no computador

Não tem build, e o app não tem dependências pra instalar. Qualquer servidor estático serve:

```bash
python -m http.server 5173 --directory web
```

Abra http://localhost:5173. Para testar no celular, use o IP do computador na mesma rede.
O modo offline (service worker) só liga em HTTPS, então teste isso no deploy.

## Testes

```bash
npm install
npx playwright install chromium
npm test              # telas e fluxos
npm run test:regras   # regras do banco no emulador (precisa de Java 25)
```

Os dois rodam sozinhos em cada pull request.

## Publicar

O app fica no Firebase Hosting. Cada merge na `main` publica o site sozinho: o trabalho `publicar`, em `.github/workflows/testes.yml`,
só roda depois que os testes passam. Se algum falhar, o app no ar não muda. Acompanhe em Actions, no GitHub.

Ao mudar a lista de arquivos do app, suba o `VERSION` em `web/sw.js`.
O `firestore.rules` continua manual: se ele mudou, publique as regras **antes** do merge ([docs/FIREBASE.md](docs/FIREBASE.md), passo 5).

Pra publicar à mão: `npx firebase-tools deploy --only hosting`.

O deploy automático funciona enquanto existirem as variáveis `GCP_PROVEDOR` e `GCP_CONTA` no GitHub (Settings › Secrets and variables › Actions › Variables).
Pra desligar, apague `GCP_PROVEDOR`. Não há chave guardada: o GitHub se identifica ao Google a cada publicação (Workload Identity Federation),
com a conta de serviço `publicar-site`, que só publica o site e só aceita este repositório, pela `main`.

A Vercel publica a pasta `desvio/` a cada merge na `main`. Ela só leva os links do endereço antigo para o novo.

## Instalar no celular

- **iPhone (Safari):** Compartilhar › Adicionar à Tela de Início.
- **Android (Chrome):** o app mostra um botão "Instalar" na aba Jogos, ou menu ⋮ › Instalar app.

No iPhone, instalar não é só atalho: o Safari apaga dados de sites que ficam 7 dias sem visita,
mas não os de apps adicionados à tela de início.

## Licença

[MIT](LICENSE). As fontes Barlow, em `web/fonts/`, têm licença própria: SIL Open Font License 1.1.
