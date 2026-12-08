# Roadmap

## Feito

- **v0.1:** APK Android sem login (Capacitor). Agenda, presença, sorteio com rodízio, placar e estatísticas.
- **v0.2:** formatos brasileiros (R$, dd/mm, 24h), aba Regras com regras da casa e envio no WhatsApp, toque com cara de app.
- **v0.3:** vira app web na Vercel. Funciona no iPhone e no Android, instala na tela de início, funciona offline e faz backup em arquivo.
- **v0.4 (agora):** grupo compartilhado com login Google e Firebase.
  Link de convite pelo WhatsApp, cada um toca em **Vou / Não vou** no próprio celular, lista ao vivo,
  organizadores e jogadores com permissões diferentes, vários grupos por pessoa. O modo sem conta continua.
  Falta ligar o projeto Firebase de verdade: [FIREBASE.md](FIREBASE.md).

## Próximo

- **Estatísticas por pessoa entre grupos:** hoje cada grupo tem seus jogadores; ligar a conta Google a um jogador já é possível, falta somar entre grupos.
- **Confirmar sem conta**, só com o nome, pra quem não quer entrar com Google (precisa de uma função no servidor pra não abrir o banco).
- O `app.js` passou de 700 linhas. Se crescer muito mais, avaliar componentes (Preact ou Svelte com Vite).

## Depois

- **Aviso quando abre vaga** ou o jogo é desmarcado (Web Push, que no iPhone só funciona com o app instalado).
- **Pix opcional:** organizador cadastra a chave e o app gera o copia-e-cola. Jogo em quadra pública continua sem custo.
- **Editar jogo** já criado (hoje só dá pra excluir e criar de novo).
- **Mais esportes** e regras por esporte (sets, tie-break).

## Fora do escopo por enquanto

- App nas lojas (App Store e Play Store). O PWA cobre os dois. O Capacitor está no histórico do git se precisar.
- Receber pagamento dentro do app. O dinheiro vai direto pro organizador.
