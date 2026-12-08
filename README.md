# Quem Fica

App web para organizar a resenha de vôlei, futebol, basquete e futevôlei:
agenda dos jogos, quem vai, sorteio de times com rodízio, placar, ranking e regras do grupo.

Roda no navegador de qualquer celular (iPhone e Android) e pode ser instalado na tela de início como um app.
É todo em português do Brasil: R$ 12,50, datas dd/mm e horário 24h.

## Como está hoje (v0.3)

- Sem login e sem servidor: os dados ficam só no aparelho de quem usa (o organizador).
- Funciona sem internet depois da primeira visita.
- Backup em arquivo (Galera › Dados do app) pra trocar de celular ou não perder nada.

Os próximos passos (grupo compartilhado, cada um confirmar pelo próprio celular, login) estão em [docs/ROADMAP.md](docs/ROADMAP.md).

## Estrutura

```
web/                 o app (é isso que vai pro ar)
  index.html         casca da página
  styles.css         visual
  app.js             toda a lógica
  sw.js              service worker (offline)
  manifest.webmanifest
  icons/  fonts/
prototipo/           protótipo antigo com demo automática (congelado)
docs/                arquitetura e roadmap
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
3. A cada `git push` na `main` sai uma versão nova; cada pull request ganha um link de prévia.

Ao mudar a lista de arquivos do app, suba o `VERSION` em `web/sw.js`.

## Instalar no celular

- **iPhone (Safari):** Compartilhar › Adicionar à Tela de Início.
- **Android (Chrome):** o app mostra um botão "Instalar" na Agenda, ou menu ⋮ › Instalar app.

No iPhone, instalar não é só atalho: o Safari apaga dados de sites que ficam 7 dias sem visita,
mas não os de apps adicionados à tela de início.
