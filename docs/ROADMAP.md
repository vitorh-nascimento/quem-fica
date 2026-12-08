# Roadmap

## Feito

- **v0.1:** APK Android sem login (Capacitor). Agenda, presença, sorteio com rodízio, placar e estatísticas.
- **v0.2:** formatos brasileiros (R$, dd/mm, 24h), aba Regras com regras da casa e envio no WhatsApp, toque com cara de app.
- **v0.3 (agora):** vira app web na Vercel. Funciona no iPhone e no Android, instala na tela de início, funciona offline e faz backup em arquivo.

## Próximo: v0.4, o grupo compartilhado

Hoje só o organizador usa: ele marca quem vai. O que falta pra "o pessoal" usar é **cada um confirmar pelo próprio celular**, e isso exige dados num servidor.

O que entra:

1. **Grupo com link de convite.** O organizador cria o grupo e manda o link no WhatsApp.
2. **Confirmar presença pelo link**, só com o nome, sem conta. É o que mais tira trabalho do organizador.
3. **Lista ao vivo:** confirmou, aparece na hora pra todo mundo. A lista de espera anda sozinha.
4. **Organizador continua com o controle:** só ele mexe em níveis, times, regras e pagamentos.

Arquitetura sugerida:

- **Supabase** (Postgres, login e tempo real), com o front continuando na Vercel.
  O tempo real resolve a lista ao vivo, as regras de acesso (RLS) separam organizador de jogador e o plano grátis aguenta muitos grupos.
- Os dados do aparelho viram cache. Quem já usa a v0.3 importa o que tem com o backup em arquivo.
- Pode ser a hora de sair do JavaScript puro pra algo com componentes (Preact ou Svelte com Vite).
  Decidir pelo tamanho do código quando a v0.4 começar.

## Depois

- **Login com Google** (como no Helian) pra o histórico de estatísticas acompanhar a pessoa entre grupos e celulares.
- **Aviso quando abre vaga** ou o jogo é desmarcado (Web Push, que no iPhone só funciona com o app instalado).
- **Pix opcional:** organizador cadastra a chave e o app gera o copia-e-cola. Jogo em quadra pública continua sem custo.
- **Editar jogo** já criado (hoje só dá pra excluir e criar de novo).
- **Mais esportes** e regras por esporte (sets, tie-break).

## Fora do escopo por enquanto

- App nas lojas (App Store e Play Store). O PWA cobre os dois. O Capacitor está no histórico do git se precisar.
- Receber pagamento dentro do app. O dinheiro vai direto pro organizador.
