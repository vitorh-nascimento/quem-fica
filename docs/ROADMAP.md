# Roadmap

## Feito

- **v0.1:** APK Android sem login (Capacitor). Agenda, presença, sorteio com rodízio, placar e estatísticas.
- **v0.2:** formatos brasileiros (R$, dd/mm, 24h), aba Regras com regras da casa e envio no WhatsApp, toque com cara de app.
- **v0.3:** vira app web na Vercel. Funciona no iPhone e no Android, instala na tela de início, funciona offline e faz backup em arquivo.
- **v0.4:** grupo compartilhado com login Google e Firebase.
  Link de convite pelo WhatsApp, cada um toca em **Vou / Não vou** no próprio celular, lista ao vivo,
  organizadores e jogadores com permissões diferentes, vários grupos por pessoa. O modo sem conta continua.
- **v0.5:** Pix copia-e-cola, confirmar só com o nome, faixa Novidades, cancelar e editar jogo, posição por esporte, cor por esporte, sorteio aleatório, faltas corrigidas e testes automáticos. Detalhes em [NOVIDADES.md](NOVIDADES.md).
- **v0.6:** tudo dentro do jogo (presença, chamada, times, placar, ranking e regras), abas Jogos e Grupo, pontos com faltas e fim de partida numa tela só.
- **v0.7:** finalizar partida sem próxima, montar times na mão e histórico de partidas do grupo e de cada pessoa.
- **v0.8:** trocar o lado dos times no placar e cara ou coroa.
- **v0.9:** editar ou apagar partida finalizada (só organizador), horário da partida e trava contra duplicata.
- **v0.10:** rodízio justo e sortear quem sai junto com os times.
- **v0.11:** sai quem está há mais jogos seguidos sem descansar, e o sorteio evita repetir parceiros do dia.
- **v0.12:** grupo mais protegido, convite que muda ao tirar alguém, confirmar só com o nome ligado e testes automáticos no GitHub.
- **v0.13:** descansar 1 partida sem virar falta, melhor de 3, zerar o placar, fim automático, animações, sons e guia de uso.

## Próximo

- **Estatísticas por pessoa entre grupos:** hoje cada grupo tem seus jogadores; ligar a conta Google a um jogador já é possível, falta somar entre grupos.
- **Virar conta Google depois** de confirmar sem conta (`linkWithPopup`, mesmo uid). Confirmar só com o nome já existe, com login anônimo do Firebase (ver FIREBASE.md).
- O `app.js` passou de 700 linhas. Se crescer muito mais, avaliar componentes (Preact ou Svelte com Vite).

## Depois

- **Aviso quando abre vaga** ou o jogo é desmarcado: feito. Faixa "Novidades" na Agenda (sem servidor) + push pronto no código, falta ligar (chave Web Push, plano Blaze, publicar `functions/`; ver FIREBASE.md).
- **Mais esportes** e regras por esporte (sets, tie-break).

## Fora do escopo por enquanto

- App nas lojas (App Store e Play Store). O PWA cobre os dois. O Capacitor está no histórico do git se precisar.
- Receber pagamento dentro do app. O dinheiro vai direto pro organizador.
