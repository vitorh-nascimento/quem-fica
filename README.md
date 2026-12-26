# Quem Fica

App web para organizar a resenha de vôlei, futebol, basquete e futevôlei:
agenda dos jogos, quem vai, sorteio de times com rodízio, placar, ranking e regras do grupo.

Roda no navegador de qualquer celular (iPhone e Android) e pode ser instalado na tela de início como um app.
É todo em português do Brasil: R$ 12,50, datas dd/mm e horário 24h.

## Como está hoje (v0.4)

- **Grupo com login Google:** o organizador cria o grupo, manda o link de convite no WhatsApp
  e cada um confirma presença pelo próprio celular. A lista atualiza ao vivo pra todo mundo.
- **Sem conta**, se preferir: os dados ficam só no aparelho, com backup em arquivo.
- Funciona sem internet depois da primeira visita.

O login e o banco usam Firebase. Pra ligar, siga [docs/FIREBASE.md](docs/FIREBASE.md); enquanto não ligar, o app roda no modo sem conta.
Próximos passos em [docs/ROADMAP.md](docs/ROADMAP.md).

## Estrutura

```
web/                 o app (é isso que vai pro ar)
  index.html         casca da página
  styles.css         visual
  app.js             toda a lógica
  cloud.js           login Google e sincronização (Firebase)
  firebase-config.js configuração pública do Firebase (null = sem conta)
  sw.js              service worker (offline)
  manifest.webmanifest
  icons/  fonts/
prototipo/           protótipo antigo com demo automática (congelado)
docs/                arquitetura, roadmap e passo a passo do Firebase
firestore.rules      quem pode ler e escrever o quê no banco
firebase.json        regras e emuladores do Firebase
vercel.json          configuração do deploy
```

Detalhes técnicos e decisões: [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Rodar no computador

Não tem build nem dependências. Qualquer servidor estático serve:

```bash
python -m http.server 5173 --directory web
```

Abra http://localhost:5173. Para testar no celular, use o IP do computador na mesma rede.
O modo offline (service worker) só liga em HTTPS, então teste isso no deploy.

## Deploy na Vercel

O `vercel.json` já diz tudo: sem build, publica a pasta `web/`.

1. Em vercel.com, **Add New › Project** e importe o repositório `quem-fica` do GitHub.
2. Não mude nada nas configurações e clique em **Deploy**.
3. A cada `git push` na `main` sai uma versão nova; cada pull request ganha um link de prévia (nela o login não funciona: a chave do Firebase só aceita o endereço do app).

Ao mudar a lista de arquivos do app, suba o `VERSION` em `web/sw.js`.

## Instalar no celular

- **iPhone (Safari):** Compartilhar › Adicionar à Tela de Início.
- **Android (Chrome):** o app mostra um botão "Instalar" na aba Jogos, ou menu ⋮ › Instalar app.

No iPhone, instalar não é só atalho: o Safari apaga dados de sites que ficam 7 dias sem visita,
mas não os de apps adicionados à tela de início.

## Licença

[MIT](LICENSE). As fontes Barlow, em `web/fonts/`, têm licença própria: SIL Open Font License 1.1.
